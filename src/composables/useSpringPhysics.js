import { onMounted, onUnmounted, ref } from 'vue'
export function useSpringPhysics({stiffness=170,damping=20,mass=1,initial=0}={}){
  const value=ref(initial), target=ref(initial), velocity=ref(0)
  let frame=0,last=0,restListeners=[]
  const tick=(now)=>{const dt=Math.min((now-last)/1000,0.032);last=now;const a=(-stiffness*(value.value-target.value)-damping*velocity.value)/mass;velocity.value+=a*dt;value.value+=velocity.value*dt
    if(Math.abs(value.value-target.value)<0.001&&Math.abs(velocity.value)<0.01){value.value=target.value;velocity.value=0;frame=0;restListeners.forEach(fn=>fn())}else frame=requestAnimationFrame(tick)}
  const animate=()=>{if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
  const setTarget=(next)=>{target.value=next;animate()}
  const impulse=(amount)=>{velocity.value+=amount;animate()}
  const onRest=(fn)=>{restListeners.push(fn);return()=>restListeners=restListeners.filter(x=>x!==fn)}
  onMounted(()=>{})
  onUnmounted(()=>cancelAnimationFrame(frame))
  return {value,target,setTarget,impulse,onRest}
}
