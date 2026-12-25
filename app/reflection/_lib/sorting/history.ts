/**
 * Sorting undo and redo
 *
 * Keeps a short history for the mounted board.
 *
 * Inputs:
 * - record takes a BoardState. restore takes the current state and an undo or redo direction.
 *
 * Manages:
 * - past keeps up to 40 snapshots. Recording a new edit clears future, the redo list.
 *
 * Outputs:
 * - restore returns a previous or later snapshot when one is available.
 *
 * Used by:
 * - The interactive SortingBoard model
 */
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
