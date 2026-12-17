/*
 * the desk · living-frost.js
 *
 * A winter effect for StoryHubs, built on living-canvas.js. Load both, in this order:
 *   <script src="/hubs/living-canvas.js" defer></script>
 *   <script src="/hubs/living-frost.js" defer></script>
 *
 * Then put it on the element to freeze:
 *   <figure class="plate" data-living="frost">...</figure>
 *
 * Frost grows in from the edges with fern-like crystals and cracks, a little snow
 * drifts across, and the reader's pointer thaws the ice like breath on a window.
 * The thawed patch freezes over again after a while. The element stays real HTML,
 * so its text, links and buttons still work.
 *
 * Options, all optional:
 *   data-living-frost="0.7"   how far the frost reaches, 0 (none) to 1 (deep)
 *   data-living-flag          the element also ripples like a flag in the wind
 *                             (for a title card or banner, not for a photo)
 *   data-living-snow="off"    no falling snow
 *
 * A hub's own script can change the frost later, for example to tie it to an
 * instrument:  el.__living.setFrost(0.9)   (eases there over a couple of seconds)
 *
 * Pick it only where cold is part of the story's own world. Reduced motion gets
 * still frost with no snow or ripple. Where the browser cannot do HTML-in-Canvas
 * the plain element is the whole lesson. Nothing is sent anywhere.
 */
(function () {
  'use strict';
  var LC = window.LivingCanvas;
  if (!LC || LC.presets.frost) return;

  var FS = [
    'uniform sampler2D uMelt;uniform float uFrost,uFlag,uSnow,uMove;',
    'float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
    'vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}',
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),u.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),u.x),u.y);}',
    'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}',
    'float ridged(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){float n=1.-abs(vn(p)*2.-1.);s+=a*n*n;p=p*2.1+vec2(3.1,7.7);a*=.5;}return s*1.3;}',
    'vec3 vor(vec2 p){vec2 n=floor(p),f=fract(p);float f1=8.,f2=8.,id=0.;',
    ' for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 r=g+h22(n+g)-f;float d=dot(r,r);',
    '  if(d<f1){f2=f1;f1=d;id=h12(n+g);}else if(d<f2){f2=d;}}',
    ' return vec3(sqrt(f1),sqrt(f2),id);}',
    'void main(){',
    ' vec2 uv=vUv;float t=uTime*uMove,shade=1.;',
    // flag ripple: fixed at the left edge like a hoist, waves grow toward the fly end
    ' if(uFlag>.5){float ph=t*1.7-uv.x*6.5,amp=uv.x*.012;',
    '  float z=sin(ph+uv.y*1.7)*.62+sin(ph*1.87+1.3-uv.y*2.6)*.27+sin(ph*3.6+uv.y*5.3)*.11;',
    '  float dz=cos(ph+uv.y*1.7)*.62+cos(ph*1.87+1.3-uv.y*2.6)*.5+cos(ph*3.6+uv.y*5.3)*.4;',
    '  uv.y+=amp*z;uv.x-=amp*.4*(1.+z);shade=1.+dz*uv.x*.09*uMove;}',
    ' if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){o=vec4(0);return;}',
    ' vec2 px=uv*uRes,q=px/170.;',
    ' float m=texture(uMelt,uv).r;',
    // frost reach, measured from the nearest edge as a share of the shorter side
    ' float side=min(uRes.x,uRes.y),edge=min(min(px.x,uRes.x-px.x),min(px.y,uRes.y-px.y))/side;',
    ' float corner=length(max(abs(uv-.5)*2.-.6,0.));',
    ' float n=fbm(q*1.6),fern=ridged(q*5.);',
    ' float reach=uFrost*(.035+.09*n)+corner*.14*uFrost;',
    ' float field=reach-edge+(fern-.5)*.03*uFrost;',
    ' float ice=smoothstep(-.004,.012,field)*(1.-smoothstep(.12,.55,m));',
    ' vec3 v=vor(q*6.);vec2 facet=h22(vec2(v.z*91.7,v.z*13.3))-.5;',
    ' vec2 ruv=uv+facet*.004*ice;',
    ' vec4 base=texture(uT,ruv);base.rgb*=shade;',
    ' vec3 col=base.rgb;float a=base.a;',
    ' if(ice>.001){',
    '  float thick=clamp(field*9.,0.,1.),rim=1.-smoothstep(0.,.03,field);',
    '  float milk=clamp(.18+.3*rim+.18*vn(px*.35)+.25*(1.-thick)*fern+.15*thick,0.,.68);',
    '  vec3 under=mix(col,vec3(dot(col,vec3(.3,.59,.11)))*vec3(.82,.92,1.08),.55);',
    '  vec3 ic=mix(under*.85+vec3(.04,.08,.12)*a,vec3(.86,.93,1.),milk);',
    '  ic+=(1.-smoothstep(0.,.04,v.y-v.x))*.07*vec3(.85,.95,1.);',
    '  float sh=h12(floor(px*.5));',
    '  ic+=step(.993,sh)*pow(.5+.5*sin(t*(3.+sh*6.)+sh*40.),8.)*1.2*uMove;',
    '  col=mix(col,ic,ice);a=max(a,ice*.92);',
    ' }',
    ' float wet=smoothstep(.06,.5,m)*step(.001,reach-edge+.05);col*=1.-.08*wet;',
    // drifting snow, three depths
    ' float snowA=uSnow*smoothstep(.02,.35,uFrost);',
    ' if(snowA>.001){for(int k=0;k<3;k++){float z=float(k)/2.,sz=mix(22.,48.,z);',
    '  vec2 s=px/sz;s.y-=t*mix(.5,1.4,z);s.x+=t*mix(.15,.45,z)+.3*sin(t*.7+s.y*.8+z*9.);',
    '  vec2 c=floor(s),f=fract(s)-.5;float r=h12(c+float(k)*17.);',
    '  if(r>.72){vec2 j=h22(c+3.)-.5;float d=length(f-j*.6),rad=mix(.035,.07,z);',
    '   float fl=(1.-smoothstep(rad*.4,rad,d))*mix(.3,.75,z)*snowA;col=mix(col,vec3(.95,.98,1.),fl);a=max(a,fl);}}}',
    ' o=vec4(col*a,a);',
    '}'
  ].join('\n');

  var MW = 64, MH = 32;

  LC.presets.frost = function (el) {
    var reduce = LC.reduce;
    var want = parseFloat(el.getAttribute('data-living-frost'));
    if (!(want >= 0)) want = 0.7;
    var flag = el.hasAttribute('data-living-flag') && !reduce;
    var snow = el.getAttribute('data-living-snow') !== 'off' && !reduce;
    var frost = reduce ? want : 0;
    var melt = new Float32Array(MW * MH), bytes = new Uint8Array(MW * MH);
    var mtex = null, last = performance.now(), moving = true, size = [1, 1];

    function breathe(x, y, amt) {
      var W = size[0], H = size[1], R = 0.12 * Math.min(W, H) + 30;
      for (var j = 0; j < MH; j++) for (var i = 0; i < MW; i++) {
        var dx = ((i + 0.5) / MW) * W - x, dy = ((j + 0.5) / MH) * H - y;
        var k = 1 - (dx * dx + dy * dy) / (R * R);
        if (k > 0) melt[j * MW + i] = Math.min(1, melt[j * MW + i] + amt * k);
      }
    }

    var h = LC.webgl({
      el: el, fs: FS, label: el.getAttribute('aria-label') || '',
      names: ['uMelt', 'uFrost', 'uFlag', 'uSnow', 'uMove'],
      onPtr: function (x, y, on) { if (on) breathe(x, y, on === 2 ? 0.6 : 0.14); },
      busy: function () { return moving; },
      uniforms: function (gl, U, W, H) {
        size = [W, H];
        var now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
        // frost eases toward its target; thawed patches slowly freeze again
        frost += (want - frost) * (reduce ? 1 : Math.min(1, dt * 1.2));
        var thawing = false;
        for (var i = 0; i < melt.length; i++) {
          if (melt[i] > 0) { melt[i] = Math.max(0, melt[i] - dt * 0.06); thawing = true; }
          bytes[i] = melt[i] * 255;
        }
        moving = !reduce || thawing || Math.abs(want - frost) > 0.002;
        if (!mtex) {
          mtex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mtex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, MW, MH, 0, gl.RED, gl.UNSIGNED_BYTE, null);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mtex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MW, MH, gl.RED, gl.UNSIGNED_BYTE, bytes);
        gl.uniform1i(U.uMelt, 2);
        gl.uniform1f(U.uFrost, frost); gl.uniform1f(U.uFlag, flag ? 1 : 0);
        gl.uniform1f(U.uSnow, snow ? 1 : 0); gl.uniform1f(U.uMove, reduce ? 0 : 1);
        gl.activeTexture(gl.TEXTURE0);
      }
    });
    if (!h) return null;
    h.setFrost = function (v) { want = Math.max(0, Math.min(1, +v || 0)); moving = true; h.kick(); };
    return h;
  };

  LC.mount();
})();
