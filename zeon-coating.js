const cache=new WeakMap();
// A shared seamless paint/height tile. Only large formed armor carries these flush
// hatches, shallow engraved joins and paired fasteners. Optics and machinery stay clean.
export function pressedArmorPaint(T) {
  if(cache.has(T))return cache.get(T);
  const N=256, height=new Uint8Array(N*N).fill(120), ink=new Uint8Array(N*N).fill(251);
  const px=(x,y,z,c)=>{const i=((y+N)%N)*N+(x+N)%N;height[i]=z;ink[i]=c;};
  function rule(x1,y1,x2,y2,z=86,c=202) {
    const n=Math.max(1,Math.abs(x2-x1),Math.abs(y2-y1));
    for(let k=0;k<=n;k++)px(Math.round(x1+(x2-x1)*k/n),Math.round(y1+(y2-y1)*k/n),z,c);
  }
  function outline(path,z,c){for(let i=1;i<path.length;i++)rule(...path[i-1],...path[i],z,c);}
  outline([[0,46],[31,46],[42,37],[109,37],[120,48],[151,48]],93,222);
  outline([[170,48],[216,48],[222,46],[255,46]],93,222);
  outline([[67,195],[96,195],[106,185],[192,185],[200,193],[244,193]],98,226);
  outline([[19,97],[24,92],[58,92],[64,98],[64,120],[58,126],[24,126],[19,120],[19,97]],93,216);
  outline([[173,104],[177,100],[215,100],[219,104],[219,126],[215,130],[177,130],[173,126],[173,104]],88,218);
  for(const [x,y] of [[23,98],[59,119],[178,105],[214,125],[40,42],[107,42],[103,191],[191,190]]) {
    rule(x-1,y,x+1,y,77,177);px(x,y+1,144,245);
  }
  for(let i=0;i<3;i++)rule(77+i*4,120,79+i*4,116,120,211);
  rule(188,108,204,108,120,211);rule(188,110,197,110,120,218);
  const rgb=new Uint8Array(N*N*4),normal=new Uint8Array(rgb.length);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const j=y*N+x,o=j*4, grain=((x*123+y*51+x*y*13)>>>0)%7-3;
    const c=Math.min(255,ink[j]+grain);rgb.set([c,c,c,255],o);
    const h=(x,y)=>height[((y+N)%N)*N+(x+N)%N];
    normal.set([128+h(x-1,y)-h(x+1,y),128+h(x,y+1)-h(x,y-1),251,255],o);
  }
  const tex=bytes=>{const t=new T.DataTexture(bytes,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
  const map=tex(rgb);map.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshStandardMaterial({map,normalMap:tex(normal),normalScale:new T.Vector2(.38,.38),
    vertexColors:true,metalness:.33,roughness:.50,side:T.DoubleSide});
  cache.set(T,material);return material;
}
