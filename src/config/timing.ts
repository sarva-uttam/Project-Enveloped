// Every duration in the journey (seconds). Tune here, nowhere else.
export const TIMING = {
  /** Door-opening arrival beat (designs with an entrance; Christmas demonstration overrides it). */
  arrive: 4.4,
  /** Camera route from the entrance to the table lean. */
  approach: 9.0,
  /** Hands rise into view at the end of the approach. */
  handsIn: 0.9,
  reach: 1.1,
  grip: 0.6,
  lift: 1.5,
  reveal: 1.8,
  /** Details overlay fades in this long after the reveal starts settling. */
  detailsFade: 0.5,
  /** Between the held beat and placement: the box closes its lid; the lantern is carried to its new spot. */
  carry: 0.6,
  place: 1.4,
  release: 0.6,
  withdraw: 0.9,
  /** Reduced motion: each camera cut fades over this long. */
  reducedCutFade: 0.35,
} as const;
