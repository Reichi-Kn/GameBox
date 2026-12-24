// Implicit smooth paint surface. Hidden control points contribute to a shared
// continuous density field; they are never drawn as individual shapes.
export const WIDTH=360,HEIGHT=240;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export function createSurface(width=540,height=360){
  const n=width*height;
  return {width,height,d:new Float32Array(n),r:new Float32Array(n),g:new Float32Array(n),b:new Float32Array(n),z:new Float32Array(n),fresh:new Float32Array(n),crest:new Float32Array(n),dominant:new Int16Array(n),strength:new Float32Array(n),blend:new Float32Array(n),rgba:new Uint8ClampedArray(n*4)};
}
export function renderSurface(marks,buffer=createSurface()){
  const {width:w,height:h,d,r,g,b,z,fresh,crest,dominant,strength,blend,rgba}=buffer,sx=w/WIDTH,sy=h/HEIGHT;
  d.fill(0);r.fill(0);g.fill(0);b.fill(0);z.fill(0);fresh.fill(0);crest.fill(0);dominant.fill(-1);strength.fill(0);blend.fill(1);rgba.fill(0);
  let left=w-1,right=0,top=h-1,bottom=0;
  for(let markIndex=0;markIndex<marks.length;markIndex++){
    const m=marks[markIndex];
    // Intersecting profiles form a continuous sculpted paint body.
    const cx=m.x*sx,cy=m.y*sy;
    const a=Math.max(3,m.rx*2.55),bb=Math.max(3,m.ry*2.55),co=Math.cos(m.angle),si=Math.sin(m.angle);
    const extentX=Math.hypot(a*co,bb*si)*sx,extentY=Math.hypot(a*si,bb*co)*sy;
    const x0=Math.max(0,Math.floor(cx-extentX)),x1=Math.min(w-1,Math.ceil(cx+extentX));
    const y0=Math.max(0,Math.floor(cy-extentY)),y1=Math.min(h-1,Math.ceil(cy+extentY));
    left=Math.min(left,x0);right=Math.max(right,x1);top=Math.min(top,y0);bottom=Math.max(bottom,y1);
    for(let y=y0;y<=y1;y++){
      const dy=(y-cy)/sy;
      for(let x=x0;x<=x1;x++){
        const dx=(x-cx)/sx,u=(dx*co+dy*si)/a,v=(-dx*si+dy*co)/bb;
        const q=u*u+v*v;if(q>=1)continue;
        const t=1-q,k=t*t*t,i=y*w+x;
        d[i]+=k;r[i]+=k*m.color[0];g[i]+=k*m.color[1];b[i]+=k*m.color[2];
        const raw=1-(m.blend??0);
        fresh[i]+=k*raw;
        // The squeezed ribbon has a raised crest and shallow groove, which
        // gradually disappear when the paint is worked with the paddle.
        if(raw>.001){
          const peak=Math.max(0,1-v*v*8),fold=Math.max(0,1-(v-.23)**2*26);
          crest[i]+=k*raw*(peak*peak*(1-.34*u*u)-.40*fold*fold);
        }
        if(k>strength[i]){strength[i]=k;dominant[i]=markIndex;}
        // A newly placed pigment stays distinct, even if its silhouette
        // overlaps existing paint. Stroke diffusion later relaxes this edge.
        if(k>.004)blend[i]=Math.min(blend[i],m.blend??0);
      }
    }
  }
  if(!marks.length)return buffer;
  const threshold=.30,channels=[r,g,b];
  // Subtle broad ridges in the direction of the last smear; no individual
  // particle highlights or repeating bead shapes.
  const ax=marks.reduce((sum,m)=>sum+Math.cos(2*m.angle),0);
  const ay=marks.reduce((sum,m)=>sum+Math.sin(2*m.angle),0);
  const direction=Math.atan2(ay,ax)*.5,co=Math.cos(direction),si=Math.sin(direction);
  const cx=marks.reduce((sum,m)=>sum+m.x,0)/marks.length,cy=marks.reduce((sum,m)=>sum+m.y,0)/marks.length;
  const coherence=Math.min(1,Math.hypot(ax,ay)/marks.length);
  const stretch=marks.reduce((sum,m)=>sum+(m.stretch||0),0)/marks.length;
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const i=y*w+x;
    // A firm impasto edge and a raised, ridged top, like tube acrylic.
    const px=x/sx-cx,py=y/sy-cy,along=px*co+py*si,cross=-px*si+py*co;
    const den=d[i];if(den<threshold-.05)continue;
    const raw=fresh[i]/den;
    const body=Math.pow(1-Math.exp(-Math.max(0,den-threshold)*.68),.64);
    const edge=smooth(.30,.95,den);
    const ridge=(.48+1.10*stretch)*coherence*Math.sin(cross*.19+along*along*.0015+along*.027)*edge;
    const piping=5.4*(crest[i]/den)*edge;
    z[i]=(16+12*raw)*body+ridge+piping;
  }
  for(let y=Math.max(1,top);y<=Math.min(h-2,bottom);y++)for(let x=Math.max(1,left);x<=Math.min(w-2,right);x++){
    const i=y*w+x,den=d[i];if(den<.22)continue;
    const alpha=smooth(.25,.37,den);
    const gx=(z[i+1]-z[i-1])*sx*.5,gy=(z[i+w]-z[i-w])*sy*.5;
    const inv=1/Math.hypot(gx,gy,1),nx=-gx*inv,ny=-gy*inv,nz=inv;
    // Diffuse, opaque satin material: restrained highlights, substantial depth.
    const light=Math.max(0,nx*(-.52)+ny*(-.55)+nz*.65);
    const raw=fresh[i]/den;
    const spec=Math.pow(Math.max(0,nx*(-.29)+ny*(-.31)+nz*.905),24)*(.15-.045*raw);
    const broad=Math.pow(Math.max(0,nx*(-.29)+ny*(-.31)+nz*.905),6)*.036;
    const bounce=Math.pow(Math.max(0,nx*.63+ny*.15+nz*.76),15)*.022;
    const shade=.56+.48*light+.08*nz;
    const rim=1-.16*(1-smooth(.30,.70,den));
    const highlight=spec+broad+bounce;
    const edgeMix=1-(1-blend[i])**2.5;
    const out=i*4;
    for(let c=0;c<3;c++){
      const average=channels[c][i]/den;
      const unmixed=marks[dominant[i]].color[c];
      const base=unmixed+(average-unmixed)*edgeMix;
      const shaded=base*shade*rim;
      rgba[out+c]=clamp(shaded+(255-shaded)*highlight,0,255);
    }
    rgba[out+3]=Math.round(alpha*255);
  }
  return buffer;
}

export function samplePigment(buffer,marks,x,y){
  const i=Math.floor(y)*buffer.width+Math.floor(x),den=buffer.d[i];
  if(!den||buffer.dominant[i]<0)return null;
  const mark=marks[buffer.dominant[i]],t=1-(1-buffer.blend[i])**2.5;
  return [buffer.r,buffer.g,buffer.b].map((channel,c)=>mark.color[c]+(channel[i]/den-mark.color[c])*t);
}
