/* State exporter for Rectangles. See wasm/hsjson.h. */
#include "rect.c"
#include "hsjson.h"

/*
 * w, h, completed, cheated.
 * numbers: w*h, the clue in each cell, or 0.
 * vEdges: w*h, index y*w+x, 1 if there is a line on the left of cell
 *   (x, y). Only x >= 1 is used; the frame is always drawn.
 * hEdges: w*h, index y*w+x, 1 if there is a line above cell (x, y).
 *   Only y >= 1 is used.
 * correct: w*h, 1 where the cell lies in a finished rectangle (upstream's
 *   get_correct: closed, no lines inside, exactly one number, the right
 *   area). Upstream shades these.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h;
    struct js j;

    (void)opts;
    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "numbers", s->grid, w * h);
    js_iarr(&j, "vEdges", s->vedge, w * h);
    js_iarr(&j, "hEdges", s->hedge, w * h);
    js_iarr(&j, "correct", s->correct, w * h);
    js_end_obj(&j);
    return js_done(&j);
}
