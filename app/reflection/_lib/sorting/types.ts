// Describe the in-memory board and the data passed across its save boundary.
import type { Group, Layout } from '../../../_lib/history'

export type Source = { id:number, title:string, url:string|null, image:string|null }
export type Membership = Omit<Group,'picks'|'rank'>
export type Save = (groups:Membership[],layout:Layout)=>void
export type Initial = {groups:Group[],layout?:Layout}

// The board indexes pins by their position in the mounted source list.
// Only stable pin IDs cross the persistence boundary.
export type BoardGroup = Omit<Membership,'ids'> & {members:number[]}
export type Point = {x:number,y:number}
export type BoardState = Point & {
  groups:BoardGroup[], reviewed:number[], active:number, positions:Point[],
  z:number, gridZoom:number, scroll:number
}
export type Dialog =
  | {kind:'guide'}
  | {kind:'continue', count:number}
  | {kind:'share', pin:number}
  | {kind:'remove', group:number}
  | {kind:'icon', group:number, icon:number}
