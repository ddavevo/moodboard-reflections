/**
 * Reflection prompts
 *
 * Keeps the titles and guidance for the five steps in display order.
 *
 * Inputs:
 * - The screens look up an entry in the shared steps array.
 *
 * Outputs:
 * - Each entry supplies an id, title and hint for the interface.
 *
 * Used by:
 * - Reflection and WeeklyTakeaway
 */
export const steps = [
  {
    id: 'sort',
    title: 'Sort your pins',
    hint: 'Group related pins on the canvas or contact sheet.'
  },
  {
    id: 'categories',
    title: 'Choose up to three groups',
    hint: 'Which three groups are you most drawn to this week?'
  },
  {
    id: 'pins',
    title: 'Choose up to three pins per group',
    hint: 'Which pins best capture what draws you to each group?'
  },
  {
    id: 'annotate',
    title: 'Reflect on each pin',
    hint: 'Look closely at one creative decision and consider how it could inform your work.'
  },
  {
    id: 'takeaway',
    title: 'Write your takeaway',
    hint: 'What do these have in common, and what does that say about the work I want to make?'
  },
]
