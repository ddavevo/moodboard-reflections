/**
 * Sorting data types
 *
 * Describes what the live board receives, remembers and passes back to React.
 *
 * Inputs:
 * - Source describes a display pin. Initial carries saved groups and optional layout.
 *
 * Outputs:
 * - BoardState and BoardGroup use temporary pin indexes. Point holds coordinates.
 * - Dialog describes a prompt. Save passes Membership records with stable pin IDs and a Layout.
 *
 * Used by:
 * - The SortingBoard model, sorting controls, gestures and undo history
 */
import type { Group, Layout } from '../../../_lib/history'

export type Source = { id:number, title:string, url:string|null, image:string|null }
export type Membership = Omit<Group,'prioritizedPinIds'|'priorityRank'>
export type Save = (groups:Membership[],layout:Layout)=>void
export type Initial = {groups:Group[],layout?:Layout}

// The board indexes pins by their position in the mounted source list.
// Only stable pin IDs cross the persistence boundary.
export type BoardGroup = Omit<Membership,'pinIds'> & {members:number[]}
export type Point = {x:number,y:number}
export type BoardState = Point & {
  groups:BoardGroup[], reviewed:number[], active:number, positions:Point[],
  gridPinIndexes:number[], z:number, gridZoom:number, scroll:number
}
export type Dialog =
  | {kind:'guide'}
  | {kind:'continue', count:number}
  | {kind:'share', pin:number}
  | {kind:'remove', group:number}
  | {kind:'icon', group:number, icon:number}
