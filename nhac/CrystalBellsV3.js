// Merry Catmas • Crystal Bells V3. Deterministic stereo synthesis, no external assets.
// Call renderCrystalBellsV3 in a module worker, then transfer both channel buffers.
// Call createCrystalBellsBuffer on the UI thread once an AudioContext exists.
export const sampleRate = 44100;
export const duration = 20;

export function renderCrystalBellsV3() {
  const { L, R, g } = synth(sampleRate);
  return [L, R].map(channel => {
    const pcm = new Float32Array(channel.length);
    // Match the original WAV's signed 16-bit rounding before Web Audio playback.
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] = Math.round(32767 * g * channel[i]) / 32768;
    }
    return pcm;
  });
}

export function createCrystalBellsBuffer(context, channels) {
  const frames = duration * sampleRate;
  if (channels.length !== 2 || channels.some(c => c.length !== frames)) {
    throw new Error("Expected 20 seconds of stereo audio at 44100 Hz");
  }
  const buffer = context.createBuffer(2, frames, sampleRate);
  channels.forEach((c, i) => buffer.copyToChannel(c, i));
  return buffer;
}

function synth(S){
const N=20*S,L=new Float64Array(N),R=L.slice(),pi=Math.PI;
let seed=311,r=()=> (seed=seed*16807%2147483647)/2147483647;
function note(t,m,v,p,kind=0){
let f=440*2**((m-69)/12)*(1+.0009*Math.sin(m*11)),a=Math.round((t+r()*.009)*S),d=(kind==1?.54:kind==2?1.19:.73)*(650/f)**.17;
let partials=[[1,.77,d],[1.0021,.31,d*.94],[2.001,.39,d*.68],[2.006,.14,d*.55],[2.71,.092,.19],[3.006,.123,.34],[4.09,.086,.16],[5.42,.076,.084],[6.8,.029,.045],[.5,.135,d*.82]];
for(let [q,h,u] of partials){
if(q*f>S*.44)continue;
let w=2*pi*q*f/S,k=Math.exp(-1/(S*u)),atk=1,kk=Math.exp(-1/(S*.0022)),amp=v*h,phase=r()*.65;
for(let i=0;i<7*u*S&&a+i<N;i++){
let z=amp*(1-atk)*Math.sin(w*i+phase);L[a+i]+=z*(1-p);R[a+i]+=z*(1+p);amp*=k;atk=atk<1e-20?0:atk*kk // số quá nhỏ làm máy tính rất chậm; về 0 cho nhanh, kết quả không đổi mẫu nào
}}
}
for(let [t,m,v,p] of [[.04,79,.84,-.13],[.42,84,.55,.27],[.87,76,.84,-.25],[1.31,79,.62,.16],[1.66,86,.39,.32],[2.08,83,.58,-.18],[2.42,79,.38,.15]])note(t,m,v,p,2);
let T=b=>2.85+b*.637+.021*Math.sin(b*1.04)+.028*Math.max(0,b-18)**2;
let tune=[[0,67],[1,72],[2,72],[2.5,74],[3,72],[3.5,71],[4,69],[5,69],[6,69],[7,74],[8,74],[8.5,76],[9,74],[9.5,72],[10,71],[11,67],[12,67],[13,76],[14,76],[14.5,77],[15,76],[15.5,74],[16,72],[17,69],[18,67],[18.5,67],[19,69],[20,74],[21,71],[22,72]];

for(let [b,m] of tune){note(T(b),m,b%1?.68:b%3==1?.97:.81,(m-71)*.027);if([1,4,7,10,13,16,19,22].includes(b))note(T(b)+.032,m+12,.24,.32,2)}
let chords=[[48,55,64,67],[53,60,65,72],[50,57,66,69],[55,59,62,71],[52,55,60,67],[53,60,64,69],[55,59,65,67]];
chords.forEach(([x,y,z,w],j)=>{let b=1+j*3;for(let [i,m,v,p] of [[0,x,.52,-.21],[.5,y,.32,-.13],[1,z,.31,.14],[1.5,w,.18,.26],[2,y,.24,-.16],[2.5,z,.21,.1]])note(T(b+i),m,v*.63,p,1)});
for(let [b,m] of [[5.5,81],[6,84],[6.5,89],[11.5,79],[12,83],[12.5,86],[17.5,84],[18,81],[18.5,77]])note(T(b)+.05,m,.099,Math.sin(b*3)*.37,2);
[48,55,60,64,67,76,79,84].forEach((m,i)=>note(T(22)+i*.068,m,.48-i*.039,(i-4)*.085,2));
let peak=0,sum=0;
for(let c of [L,R]){
let dry=c.slice();
for(let ms of [31,47,73,101,137,159,181,211]){
let lag=Math.floor(S*(ms+11*r())/1000),lp=0,buf=new Float64Array(lag);
for(let i=0;i<N;i++){let j=i%lag;lp+=.46*(buf[j]-lp);buf[j]=dry[i]+.65*lp;c[i]+=.118*lp}
}
for(let i=0;i<N;i++){c[i]=Math.tanh(c[i]*.84)*Math.min(1,(N-i)/S/1.35);peak=Math.max(peak,Math.abs(c[i]));sum+=c[i]**2}}
return {L,R,g:Math.min(.88/peak,.146/Math.sqrt(sum/(2*N)))}
}
