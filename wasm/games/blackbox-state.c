/* State exporter for Black Box. See wasm/hsjson.h. */
#include "blackbox.c"
#include "hsjson.h"

/*
 * w, h: the arena size. minBalls, maxBalls: how many balls are hidden.
 * guesses: balls the player has marked.
 * canReveal: the player may ask upstream to check ("R").
 * reveal: upstream has checked (or Solve showed the answer); the game is over.
 * justWrong: the last check failed; one laser is marked wrong or omitted.
 * nRight, nWrong, nMissed: upstream's tally once revealed.
 * arena: per arena cell (y * w + x), bits: 1 a real ball (only once
 *   revealed, never before), 2 a ball the player marked, 4 locked.
 * lasers: one object per firing position, in upstream's range order
 *   (0 at the top left, then clockwise):
 *     x, y: the cell in the (w+2) x (h+2) grid; arena cell (ax, ay) is
 *       at (ax+1, ay+1). The four corners are not range cells.
 *     kind: 0 not fired, 1 a numbered pair, 2 hit ("H"), 3 reflected ("R").
 *     n: the pair's number for kind 1, else 0.
 *     exit: the range index of the other end for kind 1, else -1.
 *     wrong: upstream marks this laser as contradicting the guesses.
 *     omitted: upstream fired this laser to show a guess is wrong.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, i, x, y;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "minBalls", s->minballs);
    js_int(&j, "maxBalls", s->maxballs);
    js_int(&j, "guesses", s->nguesses);
    js_bool(&j, "canReveal", CAN_REVEAL(s));
    js_bool(&j, "reveal", s->reveal);
    js_bool(&j, "justWrong", s->justwrong);
    js_int(&j, "nRight", s->nright);
    js_int(&j, "nWrong", s->nwrong);
    js_int(&j, "nMissed", s->nmissed);

    js_key(&j, "arena"); js_arr(&j);
    for (y = 1; y <= h; y++)
        for (x = 1; x <= w; x++) {
            unsigned int g = GRID(s, x, y);
            int v = g & (BALL_GUESS | BALL_LOCK);
            if (s->reveal) v |= g & BALL_CORRECT;
            js_ival(&j, v);
        }
    js_end_arr(&j);

    js_key(&j, "lasers"); js_arr(&j);
    for (i = 0; i < s->nlasers; i++) {
        int gx, gy, dir, kind = 0, n = 0, exitno = -1;
        unsigned int e = s->exits[i], g;
        bool wrong = false, omitted = false;
        range2grid(s, i, &gx, &gy, &dir);
        g = GRID(s, gx, gy);
        if (e != LASER_EMPTY) {
            wrong = (e & LASER_WRONG) != 0;
            omitted = (e & LASER_OMITTED) != 0;
            if (g & LASER_HIT) kind = 2;
            else if (g & LASER_REFLECT) kind = 3;
            else {
                kind = 1;
                n = g & ~LASER_FLAGMASK;
                exitno = e & ~LASER_FLAGMASK;
            }
        }
        js_obj(&j);
        js_int(&j, "x", gx);
        js_int(&j, "y", gy);
        js_int(&j, "kind", kind);
        js_int(&j, "n", n);
        js_int(&j, "exit", exitno);
        js_bool(&j, "wrong", wrong);
        js_bool(&j, "omitted", omitted);
        js_end_obj(&j);
    }
    js_end_arr(&j);

    js_end_obj(&j);
    return js_done(&j);
}
