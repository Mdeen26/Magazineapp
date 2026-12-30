precision highp float;
uniform vec2 R; uniform int S;   // S = scene
#define PI 3.14159265
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float caps(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float tor(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}

// materials: 1 cloth, 2 skin, 3 hat, 4 floor/wall, 5 gold, 6 object A, 7 object B
vec2 figure(vec3 p){
  vec2 r=vec2(9.);
  vec3 h=p-vec3(0.,1.66,.01);h.yz*=rot(-.14);h.xy*=rot(S==1?.16:-.1);
  float head=ell(h,vec3(.108,.158,.125));
  head=smin(head,ell(h-vec3(0.,-.09,.055),vec3(.062,.065,.06)),.06);
  head=smin(head,caps(p,vec3(0.,1.56,-.02),vec3(0.,1.3,-.03),.05),.05);
  head=smin(head,ell(h-vec3(0.,-.015,.125),vec3(.016,.045,.022)),.03);
  r=U(r,vec2(head,2.));
  float a=atan(p.z*1.35,p.x),y=p.y;
  float t=clamp((1.36-y)/1.4,0.,1.9);
  float rad=mix(.13,.3,smoothstep(0.,.13,t))+.42*t*t;
  float amt=.008+.075*smoothstep(.05,.9,t);
  float n=S==2?11.:7.;
  float f=sin(a*n+sin(y*3.+a)*1.1)+.45*sin(a*(n*2.+1.)+y*4.);
  float c=(length(p.xz*vec2(1.,1.35))-rad-amt*f)*.5;
  c=max(c,y-1.385);
  // standing collar
  float cr=.105+(y-1.3)*.42+.012*sin(a*5.);
  float col=max(abs(length((p.xz+vec2(0.,.03))*vec2(1.,1.1))-cr)-.007,abs(y-1.42)-.13-.04*sin(a*1.-1.5));
  c=smin(c,col*.6,.05);
  r=U(r,vec2(c,1.));
  if(S==1||S==3){
    vec3 q=h-vec3(0.,.085,-.01);q.xy*=rot(S==1?-.2:.12);
    float ha=atan(q.z,q.x),hr=length(q.xz);
    vec3 b=q;b.y+=hr*hr*(.35+.42*sin(ha*2.+.6))-.012*sin(ha*5.)*hr;
    float hat=cyl(b,S==1?.47:.38,.006,.005)*.6;
    hat=smin(hat,cyl(q-vec3(0.,.07,0.),.135-.12*max(q.y-.05,0.),.085,.035),.03);
    r=U(r,vec2(hat,3.));
  } else {
    float bun=length(h-vec3(0.,.16,-.09))-.085;
    bun=smin(bun,ell(h-vec3(0.,.03,-.03),vec3(.116,.15,.125)),.03);
    if(h.z<.045+h.y*.25) r=U(r,vec2(bun,3.)); 
  }
  return r;
}
vec2 map(vec3 p){
  if(S<=3){vec2 r=figure(p);if(S==2){r=U(r,vec2(length(p-vec3(-.62,.42,-.35))-.42,6.));r=U(r,vec2(3.2-(-p.z+2.),4.));}return r;}
  if(S==4){ // plinth still life
    vec2 r=vec2(min(p.y,p.z+1.5),4.);
    vec3 q=p-vec3(-.35,.75,-.55);
    float arch=box(q,vec3(.62,.95,.16),.012);
    vec2 ar=q.xy-vec2(0.,.28);
    float hole=max(ar.y<0.?abs(ar.x)-.36:length(ar)-.36,abs(q.z)-.5);
    arch=max(arch,-hole);r=U(r,vec2(arch,6.));
    for(int i=0;i<3;i++){float f=float(i);r=U(r,vec2(box(p-vec3(.55+.13*f,.1+.2*f,-.1-.12*f),vec3(.5-.13*f,.1,.4-.1*f),.008),7.));}
    r=U(r,vec2(length(p-vec3(-.38,.22,.12))-.22,5.));
    vec3 v=p-vec3(.72,.95,-.32);float vr=.15+.085*sin(v.y*6.+.6)-.05*smoothstep(.2,.42,v.y);
    r=U(r,vec2(max(length(v.xz)-vr,abs(v.y)-.36)*.6,1.));
    float st=caps(v,vec3(0.,.3,0.),vec3(-.12,.95,.02),.009);st=min(st,caps(v,vec3(0.,.3,0.),vec3(.16,.78,.05),.009));r=U(r,vec2(st,3.));
    r=U(r,vec2(ell(v-vec3(-.12,.97,.02),vec3(.11,.05,.11)),3.));r=U(r,vec2(ell(v-vec3(.17,.8,.05),vec3(.08,.04,.08)),3.));
    return r;
  }
  // rings
  vec2 r=vec2(p.y+.02*sin(p.x*4.+sin(p.z*3.)*1.3)+.012*sin(p.z*7.+p.x*3.),1.);
  vec3 a=p-vec3(-.2,.5,0.);a.yz*=rot(1.35);a.xy*=rot(.25);r=U(r,vec2(tor(a,vec2(.42,.075)),5.));
  vec3 b=p-vec3(.32,.42,.05);b.xy*=rot(1.25);b.yz*=rot(.35);r=U(r,vec2(tor(b,vec2(.36,.05)),5.));
  vec3 c=p-vec3(.05,.1,.68);r=U(r,vec2(tor(c,vec2(.26,.05)),5.));
  r=U(r,vec2(length(p-vec3(-.48,.13,.55))-.13,6.));r=U(r,vec2(length(p-vec3(-.75,.09,.3))-.09,6.));r=U(r,vec2(length(p-vec3(.05,.12,.68))-.1,6.));
  return r;
}
vec3 nor(vec3 p){vec2 e=vec2(.0012,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shadow(vec3 o,vec3 d){float t=.02,r=1.;for(int i=0;i<50;i++){float h=map(o+d*t).x;r=min(r,9.*h/t);t+=clamp(h,.012,.12);if(r<.005||t>4.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<6;i++){float d=.045*float(i);s+=w*(d-map(p+n*d).x);w*=.7;}return clamp(1.-2.2*s,0.,1.);}
vec3 studio(vec3 d){float a=smoothstep(.35,.8,d.y+.35*d.x);float b=smoothstep(.12,.0,abs(d.x+.55))*step(-.3,d.y);return vec3(.07)+vec3(1.25,1.2,1.1)*a+vec3(1.)*b*.9;}
vec3 pal(float m){
  if(S==1){if(m<1.5)return vec3(.72,.02,.05);if(m<2.5)return vec3(.23,.11,.07);return vec3(.62,.012,.035);}
  if(S==2){if(m<1.5)return vec3(.02,.09,.62);if(m<2.5)return vec3(.42,.22,.13);if(m<3.5)return vec3(.02,.015,.015);if(m<4.5)return vec3(.93,.5,.06);return vec3(.9,.23,.05);}
  if(S==3){if(m<1.5)return vec3(.025);if(m<2.5)return vec3(.62,.6,.57);return vec3(.02);}
  if(S==4){if(m<1.5)return vec3(.03,.1,.5);if(m<3.5)return vec3(.75,.06,.08);if(m<4.5)return vec3(.9,.52,.5);if(m<6.5)return vec3(.9,.8,.7);return vec3(.8,.25,.13);}
  if(m<1.5)return vec3(.03,.2,.14);return vec3(.93,.89,.84);
}
vec4 scene(vec2 uv){
  vec3 o,ta;float fl;
  if(S==1){o=vec3(.25,1.42,3.);ta=vec3(0.,1.33,0.);fl=2.75;}
  else if(S==2){o=vec3(-.9,1.05,4.2);ta=vec3(-.08,.93,0.);fl=2.5;}
  else if(S==3){o=vec3(1.7,1.5,2.2);ta=vec3(0.,1.43,0.);fl=3.2;}
  else if(S==4){o=vec3(.35,1.35,4.4);ta=vec3(.12,.92,0.);fl=2.6;}
  else {o=vec3(.1,2.7,2.5);ta=vec3(-.05,.25,.12);fl=2.9;}
  vec3 f=normalize(ta-o),s=normalize(cross(f,vec3(0.,1.,0.))),u=cross(s,f),d=normalize(uv.x*s+uv.y*u+fl*f);
  float t=.5;vec2 h;bool hit=false;
  for(int i=0;i<220;i++){h=map(o+d*t);if(h.x<.0006*t){hit=true;break;}t+=h.x*.8;if(t>9.)break;}
  if(!hit)return vec4(0.);
  vec3 p=o+d*t,n=nor(p),L=normalize(S==3?vec3(-.5,.75,.55):vec3(-.65,.85,.7));
  vec3 alb=pal(h.y);
  if(h.y==1.)n=normalize(n+.03*(vec3(noise(p.xy*160.),noise(p.yz*160.),noise(p.zx*160.))-.5));
  float df=max(dot(n,L),0.)*shadow(p+n*.004,L),oc=ao(p,n),fr=pow(1.-max(dot(n,-d),0.),3.);
  vec3 col;
  if(h.y==5.){vec3 r=reflect(d,n);col=studio(r)*vec3(1.05,.68,.28)*(.35+.65*oc);col+=vec3(1.,.8,.4)*pow(max(dot(r,L),0.),60.)*df;}
  else{
    vec3 key=vec3(2.3,2.15,1.95),fill=vec3(.34,.38,.48);
    col=alb*(key*df+fill*oc*(.6+.4*n.y)+vec3(.35)*oc*max(dot(n,normalize(vec3(.9,.1,-.2))),0.));
    float sp=pow(max(dot(reflect(d,n),L),0.),h.y==2.||h.y==6.?28.:10.);
    col+=sp*df*(h.y==2.?vec3(.35):h.y==4.?vec3(0.):.09+alb*.2);
    if(h.y!=4.)col+=fr*oc*(alb*.8+.04);
  }
  return vec4(col,1.);
}
vec3 silk(vec2 p){
  vec2 q=p*rot(S==6?.7:-.5);float e=.003;vec3 H;
  for(int k=0;k<3;k++){vec2 z=q+vec2(k==1?e:0.,k==2?e:0.);
    z.x+=.35*sin(z.y*1.3+.7)+.14*sin(z.y*3.1+z.x*1.7);z.y+=.18*sin(z.x*2.3);
    float v=sin(z.x*4.6+1.3*sin(z.y*1.1))+.5*sin(z.x*9.3+2.*sin(z.y*1.7+1.))+.18*sin(z.x*21.+3.*z.y+2.*sin(z.y*3.));
    v=v<0.?v*.55:v;if(k==0)H.x=v;else if(k==1)H.y=v;else H.z=v;}
  vec3 n=normalize(vec3(-(H.y-H.x)/e*.16,-(H.z-H.x)/e*.16,1.));
  vec3 L=normalize(vec3(-.6,.5,.75));float d=max(dot(n,L),0.),s=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),7.);
  vec3 a=S==6?vec3(.86,.8,.72):vec3(.85,.16,.32);
  return a*(.13+1.05*d)*(.72+.2*H.x)+s*(a*.45+.18);
}
vec3 flower(vec2 p){
  vec3 c=mix(vec3(.012,.014,.02),vec3(.05,.035,.06),smoothstep(1.3,0.,length(p)));
  p-=vec2(.05,.08);
  for(int i=0;i<9;i++){float fi=float(i),R0=1.02-fi*.095,n=i<4?5.:6.;
    for(int k=0;k<6;k++){if(float(k)>=n)break;
      float a=float(k)*2.*PI/n+fi*2.4+.2*sin(fi*3.+float(k));vec2 q=p*rot(a);
      float x=q.x/R0;if(x<0.||x>1.15)continue;
      float edge=.62*R0*pow(max(x,0.),.62)*sqrt(max(1.-pow(x/(1.+.05*sin(q.y*18./R0+fi)),5.),0.));
      float sd=edge-abs(q.y);float m=smoothstep(0.,.006,sd);
      float sh=smoothstep(-.09,.05,sd+.02);c*=mix(1.,.62,sh*(1.-m));
      float v=.5+.5*sin(q.y/(x+.12)*46.+noise(q*9.+fi)*3.);
      float L=.2+.95*x*x*(.72+.28*cos(a+2.2))+.09*v*x+.25*smoothstep(.05,.0,sd)*x;
      float fold=.8+.3*sin(q.y*7./R0+fi*1.7);
      vec3 b=mix(vec3(.5,.02,.1),vec3(1.,.6,.56),clamp(x*x*.9+fi*.02,0.,1.));
      c=mix(c,b*L*fold,m);
    }}
  return c;
}
void main(){
  vec3 col=vec3(0.);float al=0.;
  for(int i=0;i<3;i++)for(int j=0;j<3;j++){
    vec2 uv=(2.*(gl_FragCoord.xy+vec2(float(i),float(j))/3.-.33)-R)/R.y;
    vec4 c=S<6?scene(uv):vec4(S<8?silk(uv*1.1):flower(uv*.95),1.);
    c.rgb=c.rgb/(1.+.28*c.rgb);c.rgb=pow(max(c.rgb,0.),vec3(S>=6?.75:.4545));
    c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.35);
    col+=c.rgb*c.a;al+=c.a;}
  col/=9.;al/=9.;
  col+=(hash(gl_FragCoord.xy)-.5)*.035*al;
  gl_FragColor=vec4(col,al);
}
