// The title screen's shot: Lin in the rain, looking up at the sign on the roof.

/** A field of view that always shows the same width, whatever the shape of the screen. */
const acrossView = (across, aspect) => 2 * Math.atan(Math.tan(across / 2) / aspect);

export function createTitle(game) {
  let time = 0;
  const LIN = 0;
  game.place(LIN, -16.2, -2.9, -Math.PI * 0.47, false);
  return {
    /** Aims the camera. Runs before each frame of the title screen. */
    frame(dt, aspect, calm) {
      time += dt;
      const x = calm ? 0 : Math.sin(time * 0.11) * 1.2;
      game.shot([-3.2, 1.3, -x * 0.9], [-23, 5.1, -x * 0.35], acrossView(1.16, aspect));
    },
  };
}
