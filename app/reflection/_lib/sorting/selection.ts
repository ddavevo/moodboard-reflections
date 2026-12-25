// Work with pin indexes for individual clicks, drag selection and reordering.
export function toggle(selection:number[],pin:number){
  return selection.includes(pin) ? selection.filter(i=>i!==pin) : [...selection,pin]
}

export function marquee(initial:number[], pins:HTMLElement[], bounds:DOMRect[], area:DOMRect){
  const selected=new Set(initial)
  bounds.forEach((rect,i)=>{
    if(rect.right>area.left && rect.left<area.right && rect.bottom>area.top && rect.top<area.bottom)
      selected.add(Number(pins[i].dataset.pin))
  })
  return [...selected]
}

export function reorder(members:number[],pin:number,before?:number){
  if(pin===before) return members
  const rest=members.filter(i=>i!==pin)
  const dest=before===undefined ? -1 : rest.indexOf(before)
  rest.splice(dest<0 ? rest.length : dest,0,pin)
  return rest
}
