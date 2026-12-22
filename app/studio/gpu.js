import * as T from "three";

const vertexShader = `
varying vec3 localP;
varying vec3 viewN;
varying vec2 tex;
varying float top;
void main(){
  tex=uv; localP=position;
  viewN=normalMatrix*normal;
  top=abs(normal.z);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
uniform vec3 pigment;
uniform float kind, dim, px, shadePass, studio, sweep;
uniform vec2 viewport;
uniform sampler2D printArt, heightMap;
varying vec3 localP,viewN;
varying vec2 tex;
varying float top;
float sat(float x){return clamp(x,0.,1.);}
float band(float a,float f){return sat(1.-abs(a)*f);}
float noise(vec2 p){return fract(52.982*.9999*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
void main(){
  vec3 base=pigment;
  if(kind>1.5){
    vec4 artwork=texture2D(printArt,vec2(tex.x,1.-tex.y));
    if(artwork.a<.43)discard;
    base=artwork.rgb;
  }
  if(shadePass<.5){gl_FragColor=vec4(1.);return;}
  vec3 N=normalize(viewN);
  float x=N.x, y=N.y, n=N.z;
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 off=uv-.5;
  float grain=noise(gl_FragCoord.xy);
  // The orthographic depth buffer is linear. Measure occlusion in object
  // units so contact shadows survive changes in zoom and pixel density.
  float occ=0.;
  for(int i=0;i<24;i++){
    float t=float(i),angle=t*2.4+.72;
    float dist=max(1.,px*(.012+.186*t*t/576.));
    vec2 vec=round(dist*vec2(cos(angle),-sin(angle)));
    float dz=(gl_FragCoord.z-texture2D(heightMap,uv+vec/viewport).x)*40.*px;
    float limit=.7+.36*dist;
    float reach=dz*n+dot(vec,N.xy);
    if(dz>.15 && dz<px*.98 && reach>limit){
      occ+=(1.-max(0.,dot(vec,vec2(.51,-.85))/dist)*.66)
        *sat((reach-limit)/(limit*1.3))*(1.-dz/px);
    }
  }
  float shadow=max(.37,1.-occ*(1.27/24.));
  vec3 result;
  if(kind>.5 && kind<1.5){
    vec3 reflected=reflect(vec3(0.,0.,-1.),N);
    float u=reflected.x+.19*off.x,v=reflected.y+.24*off.y,f=reflected.z;
    float bar=v+.26*u+.14*f+.11*sweep;
    float a=40.+85.*sat(bar+.32)+34.*sat(-f);
    a+=149.*sat((bar-.156)*18.)*sat((.72-bar)*9.);
    a+=115.*band(bar+.48,6.1);
    a+=184.*band(u+.405*f-.37,5.7)*sat((v+.74)*10.);
    a*=1.-.86*band(bar+.062,10.5);
    a*=1.-.82*band(u+.33*f+.62,8.);
    a+=117.*band(bar-.87,11.)+126.*band(u+.84,14.)+110.*sat(1.-n*6.);
    result=vec3(1.018,1.,.963+.127*dim)*(a+grain*4.)*shadow/255.;
  }else{
    vec3 key=mix(vec3(-.43,.64,.64),vec3(.66,.43,.62),dim);
    float l=dot(N,key);
    float shine=max(0.,dot(N,vec3(-.3,.41,.861)));
    float rim=pow(1.-sat(n),3.);
    float spec=32.*pow(shine,12.)+12.*pow(shine,4.)+rim*13.+sat(n)*3.5;
    float light=.423+.34*max(0.,l)+.178*l+.075*y+.16*n+.145*off.y-.083*off.x;
    // Diffuse fill and a broad moving strip of window light. Dark
    // polymer keeps its charcoal colour as it turns through the key.
    float windowLight = studio * (1.-dim);
    float stripe = band(off.x + .77*off.y + .43 - sweep*.85, 4.);
    spec=mix(spec, spec*.57 + (8.6+stripe*5.)*sat(n), windowLight);
    light+=windowLight*(.097*sat(n)-.06*max(0.,l)+.039*stripe);
    float facing=smoothstep(.60,.9,top);
    float path=mix(localP.z*71.,dot(localP.xy,vec2(.719,.695))*59.,facing);
    float filament=sin(path*6.283185)*mix(.085,.041,facing)*sat(1.45-1.5*fwidth(path));
    float white=(spec*(1.-.64*base.g)+grain*(11.4-4.2*studio))*shadow/255.;
    result=base*(min(light,1.04)+filament)*shadow*(1.-.12*dim)+vec3(white*(1.+.05*windowLight),white,white*(1.02-.085*windowLight));
  }
  gl_FragColor=vec4(result,1.);
}`;
export function webgl(canvas, gl) {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0, 40);
  camera.position.z = 20;
  const target = new T.WebGLRenderTarget(1, 1);
  target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const shared = {
    dim: { value: 0 },
    sweep: { value: 0 },
    studio: { value: 0 },
    px: { value: 0 },
    shadePass: { value: 0 },
    viewport: { value: new T.Vector2() },
    heightMap: { value: null },
  };
  const textures = new Map();
  let error = false;
  renderer.debug.onShaderError = () => {
    error = true;
  };
  function prepare(m, paint) {
    const { pigment, kind, art } = m.userData;
    let mat = m.material;
    if (!mat.isShaderMaterial) {
      mat.dispose();
      if (art && !textures.has(art)) {
        const t = new T.CanvasTexture(art);
        t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        textures.set(art, t);
      }
      mat = new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          ...shared,
          kind: { value: kind },
          printArt: { value: art ? textures.get(art) : null },
          pigment: { value: new T.Vector3() },
        },
      });
      m.material = mat;
    }
    const p = parseInt((paint[pigment] || pigment).slice(1), 16);
    mat.uniforms.pigment.value.set((p >> 16) / 255, ((p >> 8) & 255) / 255, (p & 255) / 255);
  }
  return {
    render(scene, { w, h, scale, isKey, sweep }, paint, dim) {
      const dpr = Math.min(2, Math.max(1.25, devicePixelRatio), Math.sqrt(2450000 / (w * h)));
      const width = Math.round(w * dpr),
        height = Math.round(h * dpr);
      if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
      if (target.width !== width || target.height !== height) target.setSize(width, height);
      camera.right = w / (2 * scale);
      camera.left = -camera.right;
      camera.top = h / (2 * scale);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      scene.traverseVisible((m) => {
        if (m.isMesh) prepare(m, paint);
      });
      shared.dim.value = dim ? 1 : 0;
      shared.studio.value = isKey ? 1 : 0;
      shared.sweep.value = sweep;
      shared.viewport.value.set(width, height);
      shared.px.value = scale * dpr;
      shared.shadePass.value = 0;
      shared.heightMap.value = null;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      shared.shadePass.value = 1;
      shared.heightMap.value = target.depthTexture;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      if (textures.size > 2) {
        const [a, t] = textures.entries().next().value;
        t.dispose();
        textures.delete(a);
      }
      if (error) throw Error("This graphics driver cannot compile the print shader.");
    },
    dispose() {
      textures.forEach((t) => t.dispose());
      target.dispose();
      renderer.dispose();
    },
  };
}
