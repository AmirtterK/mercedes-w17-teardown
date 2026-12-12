"""Score for Mercedes-AMG F1 W17 Teardown: sleek electronic bed + crisp UI clicks,
servo/aero sweeps on layer peels, and subtle V6 firing pulse synced to 1/240 playback."""

import os

from sfx.score_kit import airy, bed, chords, hz, motor, thud
from sfx.synth import click

TIMELINE = "../w17-teardown-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "w17-teardown-score.wav")
TARGET_LUFS = -14.0
SEED = 26

CHORDS = chords(
    "Dm9:D2 A2 C3 E3 F3/D1",
    "Bbmaj7:Bb1 F2 A2 D3/Bb1",
    "Gm9:G2 D3 F3 A3/G1",
    "C6:C2 G2 A2 E3/C1",
)
MOTIF = [(0.5, hz("A4")), (1.5, hz("F4")), (2.5, hz("E4"))]
CLICKS = (3.8, 7.2, 11.2, 15.4, 19.4, 23.4, 26.2, 27.6)
RPM_EV = (19.4, 9000.0, 14600.0, 1.8)


def smoother(x):
    u = min(1.0, max(0.0, x))
    return u * u * u * (u * (u * 6 - 15) + 10)


def rpm_at(t):
    t0, a, b, d = RPM_EV
    return a + (b - a) * smoother((t - t0) / d)


def firings(dur, dt=1 / 480):
    out, th, t, nxt = [], 18.0, 0.0, 120.0
    while t < dur:
        th += rpm_at(t) / 60 * 360 * dt / 240.0
        if th >= nxt:
            out.append(t)
            nxt += 120.0
        t += dt
    return out


def score(mix, tl):
    dur = tl["duration"]
    left, right, low, drums = bed(
        dur,
        96,
        CHORDS,
        MOTIF,
        motif_voice="epiano",
        kicks=(0, 2.5),
        snares=(),
        hats=8,
        swing=0.0,
        keys_vel=0.68,
        keys_lp=3800,
    )
    mix.put_stereo(0, left, right, 0.12)
    mix.put(0, low, 0.11)
    mix.put(0, drums, 0.04)

    # Subtle V6 power-stroke pulses (louder when inside the engine core 15.4..26.8)
    for t in firings(dur - 0.3):
        gain = 0.048 if 15.0 <= t <= 26.8 else 0.022
        mix.put(t, thud(68, 0.045, 0.25), gain)

    for t in CLICKS:
        mix.put(t, click(2500, 0.025), 0.055)

    # Camera / teardown layer air swooshes
    for t in (3.8, 7.2, 11.2, 15.4, 23.4, 26.2):
        mix.put(t, airy(1.1, 600, 1500, 0.6), 0.02)

    # MGU-K / RPM sweep motor whine during 14,600 RPM climb
    mix.put(RPM_EV[0], motor(RPM_EV[3] + 0.4, f0=260, grit_hz=1800, wobble=22), 0.024)
