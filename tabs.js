/* Glass tab bar: the active tab is a bead that sinks, travels under the glass and resurfaces at the next tab. */
function createTabs(nav, still) {
  const canvas = nav.querySelector('canvas'), links = [...nav.querySelectorAll('a')];
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  const icons = links.map(a => a.querySelector('svg')), labels = links.map(a => a.querySelector('span'));
  const XS = [390, 540, 690], K = 0.52, DPR = Math.min(2, devicePixelRatio || 1);
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;
  const io = x => ((x = cl(x)) < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), out = x => 1 - (1 - cl(x)) ** 5;
  let cur = 0, next = 0, move = null, U = null;
  const mark = i => links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  mark(0);
  const go = i => { if (i !== next) { next = i; mark(i); } };
  if (!gl) return { go, frame() {} };

  // stage units: the bar is 508 x 124 around (540, 600); one unit is K CSS px
  const VS = `#version 300 es
  in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const FS = `#version 300 es
  precision highp float;
  uniform vec2 uRes;uniform float uDpr,uSw;uniform vec3 uB;uniform vec2 uTap;out vec4 o;
  const vec3 ACC=vec3(1.,.27,.42);
  float sq(float x){return x*x;}
  float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
  vec2 bead(){return vec2(uB.x,572.-uB.y*46.);}
  float shape(vec2 p){float bar=box(p-vec2(540.,600.),vec2(254.,60.),46.);vec2 q=p-bead();float s=uB.z;q.x/=s;q.y*=mix(1.,s,.35);
    return smin(bar,(length(q)-46.)*min(1.,1./mix(1.,s,.35)),38.);}
  void main(){
    vec2 p=(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr-vec2(172.,93.))/${K}+vec2(540.,600.);
    float d=shape(p),e=1.5;vec2 g=vec2(shape(p+vec2(e,0.))-d,shape(p+vec2(0.,e))-d)/e;
    float in_=smoothstep(1.,-1.,d);
    vec3 glass=vec3(.035,.035,.04)+.035*exp(d/15.);
    vec2 b=bead(),q=p-vec2(b.x,b.y+10.);float l=length(q*vec2(1./uB.z,1.15));
    glass+=ACC*(exp(-l/78.)*.34+exp(-l/26.)*.34*uB.y);
    float r=length(p-vec2(uTap.x,600.));
    glass+=(ACC*.6+.2)*exp(-sq((r-20.-uTap.y*90.)/3.))*max(0.,1.-uTap.y/.45)*.22*step(0.,uTap.y);
    float rim=exp(-sq((d+1.8)/1.5)),lit=.2+.8*pow(clamp(dot(normalize(g+1e-4),normalize(vec2(-.35,-.94))),0.,1.),1.4);
    glass+=(vec3(.5)+ACC*.35)*rim*lit;
    float sx=286.+508.*uSw+(p.y-600.)*.7;
    glass+=exp(-sq((p.x-sx)/46.))*sin(3.14159*uSw)*.06;
    glass+=.05*smoothstep(-30.,-4.,d)*clamp((600.-p.y)/62.,0.,1.);
    vec2 s=(p-(b+vec2(-14.,-20.)*uB.y))*vec2(.6,1.4);
    glass+=exp(-dot(s,s)/60.)*.2*uB.y;
    glass=1.-exp(-glass*1.25);
    float shade=.55*exp(-max(d,0.)/26.)*smoothstep(0.,14.,min(min(p.x-212.,868.-p.x),min(p.y-425.,704.-p.y)));
    o=vec4(glass*in_,mix(shade,.94,in_));
  }`;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(x)); return { go, frame() {} }; }
    gl.attachShader(pr, x);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  U = Object.fromEntries(['uRes', 'uDpr', 'uB', 'uTap', 'uSw'].map(n => [n, gl.getUniformLocation(pr, n)]));
  canvas.width = 344 * DPR; canvas.height = 148 * DPR;
  nav.classList.add('live');

  function paint(s) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uDpr, DPR);
    gl.uniform3f(U.uB, s.x, s.rise, s.sx); gl.uniform2f(U.uTap, s.tapX, s.age); gl.uniform1f(U.uSw, s.sw);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    icons.forEach((el, i) => {
      const a = cl(1 - Math.abs(s.x - XS[i]) / 96) ** 1.5 * cl(s.rise), la = cl((a - 0.55) / 0.45) ** 1.5;
      el.style.transform = `translateY(${-38 * a}px) scale(${1 + 0.1 * a})`;
      el.style.opacity = a > 0.02 ? mix(0.55, 1, cl(a * 1.3)) : '';
      el.style.strokeDashoffset = i === cur ? 1 - s.draw : 0;
      labels[i].style.opacity = la;
      labels[i].style.transform = `translateY(${7 * (1 - la)}px)`;
      labels[i].style.filter = la < 1 ? `blur(${(1 - la) * 4}px)` : '';
    });
  }
  const rest = () => ({ x: XS[cur], rise: 1, sx: 1, tapX: 0, age: -1, sw: 0, draw: 1 });
  paint(rest());
  function frame(now) {
    if (next !== cur && (!move || now >= move.t + move.d)) {
      if (still) { cur = next; return paint(rest()); }
      move = { t: now, a: cur, b: next, d: Math.abs(next - cur) > 1 ? 0.9 : 0.7 };
      cur = next;
    }
    if (!move) return;
    const t = now - move.t, { a, b, d } = move, k = cl(t / d);
    if (t > d + 1) { move = null; return paint(rest()); }
    paint({
      x: mix(XS[a], XS[b], io(k)),
      rise: k < 1 ? 1 - 0.9 * Math.max(0, Math.sin(Math.PI * Math.min(1, k * 1.08))) ** 0.7 : 1 + 0.06 * Math.exp(-(t - d) * 9) * Math.sin((t - d) * 22),
      sx: 1 + 0.55 * Math.sin(Math.PI * k) * (Math.abs(b - a) > 1 ? 1.25 : 1),
      tapX: XS[b], age: t, sw: cl((t - d * 0.9) / 0.9),
      draw: k < 0.5 ? 1 - io((k - 0.25) / 0.25) : out((t - d * 0.5) / 0.6),
    });
  }
  return { go, frame };
}
