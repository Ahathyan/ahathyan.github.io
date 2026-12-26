/* Post effects: camera motion blur, soft glow and a light vignette.
   The scene is drawn into a multisampled target with its depth. Each pixel is then
   traced back to where it was on the previous frame, and blurred along that path,
   so near objects streak more than far ones, as on a real camera. */
import * as T from 'three';

const SHUTTER = 9;       // milliseconds the virtual shutter stays open; higher blurs more
const MAX_BLUR = .035;   // longest streak, as a share of the screen
const GLOW = .2;

const vertexShader = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false });

/* returns null where the browser lacks WebGL 2; the caller then draws directly */
export function createFx(R, { blur = true } = {}) {
  if (!R.capabilities.isWebGL2) return null;

  const scene = new T.WebGLMultisampleRenderTarget(1, 1, { encoding: T.sRGBEncoding, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  scene.samples = 4;
  scene.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const small = () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const a = small(), b = small();

  const bright = pass({ map: { value: scene.texture } }, `uniform sampler2D map;varying vec2 u;
    void main(){vec3 c=texture2D(map,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.8,1.,l),1.);}`);
  const soften = pass({ map: { value: null }, step: { value: new T.Vector2() } }, `uniform sampler2D map;uniform vec2 step;varying vec2 u;
    void main(){vec3 c=texture2D(map,u).rgb*.227;
    c+=(texture2D(map,u+step*1.385).rgb+texture2D(map,u-step*1.385).rgb)*.316;
    c+=(texture2D(map,u+step*3.231).rgb+texture2D(map,u-step*3.231).rgb)*.0705;gl_FragColor=vec4(c,1.);}`);
  const final = pass({
    map: { value: scene.texture }, depth: { value: scene.depthTexture }, glow: { value: a.texture },
    back: { value: new T.Matrix4() }, res: { value: new T.Vector2() }, shutter: { value: 0 },
  }, `uniform sampler2D map,glow;uniform highp sampler2D depth;uniform highp mat4 back;uniform vec2 res;uniform float shutter;varying vec2 u;
    float noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){vec3 c=texture2D(map,u).rgb;float n=noise(gl_FragCoord.xy);
    if(shutter>0.){highp vec4 now=vec4(vec3(u,texture2D(depth,u).r)*2.-1.,1.),was=back*now;
      if(was.w>0.){vec2 v=(now.xy-was.xy/was.w)*.5*shutter;float len=length(v);v*=min(1.,${MAX_BLUR}/max(len,1e-6));
        if(length(v*res)>.75){c=vec3(0.);for(int i=0;i<12;i++)c+=texture2D(map,clamp(u+v*((float(i)+n)/12.-.5),0.,1.)).rgb;c/=12.;}}}
    vec3 g=texture2D(glow,u).rgb*${GLOW};c=1.-(1.-c)*(1.-g);
    vec2 q=u-.5;c*=1.-.32*smoothstep(.18,.62,dot(q,q)*1.3);
    gl_FragColor=vec4(c+(n-.5)/255.,1.);}`);

  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), final), stage = new T.Scene(), eye = new T.Camera();
  quad.frustumCulled = false; stage.add(quad);
  const run = (material, target) => { quad.material = material; R.setRenderTarget(target); R.render(stage, eye); };
  const view = new T.Matrix4(), before = new T.Matrix4(), size = new T.Vector2();
  let last = null;

  return {
    resize() {
      R.getDrawingBufferSize(size);
      scene.setSize(size.x, size.y); final.uniforms.res.value.copy(size);
      const w = Math.max(1, size.x >> 2), h = Math.max(1, size.y >> 2); a.setSize(w, h); b.setSize(w, h);
      last = null;
    },
    /* ms: time since the previous frame, so the blur looks the same at any frame rate */
    render(S, cam, ms) {
      view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const U = final.uniforms;
      U.shutter.value = blur && last === cam && ms < 500 ? Math.min(1, SHUTTER / Math.max(1, ms)) : 0; // no streak across a cut
      U.back.value.copy(view).invert().premultiply(before);
      before.copy(view); last = cam;
      R.setRenderTarget(scene); R.render(S, cam);
      run(bright, a);
      const s = soften.uniforms;
      for (const r of [1, 2.2]) {
        s.map.value = a.texture; s.step.value.set(r / a.width, 0); run(soften, b);
        s.map.value = b.texture; s.step.value.set(0, r / a.height); run(soften, a);
      }
      run(final, null);
    },
  };
}
