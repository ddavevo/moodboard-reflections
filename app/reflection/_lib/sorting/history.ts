// Keep up to 40 undo snapshots for this sorting session.
import type { BoardState } from './types'

export class BoardHistory {
  private past:BoardState[]=[]
  private future:BoardState[]=[]

  get canUndo(){ return this.past.length>0 }
  get canRedo(){ return this.future.length>0 }

  record(state:BoardState){
    this.future=[]
    this.past.push(structuredClone(state))
    if(this.past.length>40) this.past.shift()
  }

  restore(state:BoardState, direction:'undo'|'redo'){
    const undo=direction==='undo'
    const saved=(undo?this.past:this.future).pop()
    if(saved) {
      const destination=undo?this.future:this.past
      destination.push(state)
    }
    return saved
  }
}
