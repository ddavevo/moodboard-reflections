// Map group icon numbers to shapes, colors and readable labels.
import type { BoardGroup } from './types'

export const hues=['Blue','Purple','Orange','Green','Rose','Teal','Ochre','Indigo']
export const colors=['#2464cf','#8645c4','#d45517','#398142','#c9336b','#00837c','#ab7507','#494ba6']
export const forms=['square','triangle','diamond','circle','cross','hexagon','star','semicircle']
export const iconName=(id:number)=>hues[id>>3]+' '+forms[id%8]
export const label=(group:BoardGroup)=>group.name || iconName(group.icon)

export function nextIcon(groups:BoardGroup[]){
  const used=new Set(groups.map(g=>g.icon))
  for(let k=0;k<64;k++){
    const shape=k%8
    const id=shape+8*((shape+Math.floor(k/8))%8)
    if(!used.has(id)) return id
  }
  return groups.length%64
}
