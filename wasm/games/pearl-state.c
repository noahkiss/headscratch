/* State exporter for Pearl. See wasm/hsjson.h. */
#include "pearl.c"
#include "hsjson.h"

/*
 * Cells are indexed y*w+x. Directions are bits: R=1 U=2 L=4 D=8.
 * clues: per cell, 0 none, 1 black pearl (the loop turns here),
 *   2 white pearl (the loop goes straight through).
 * lines: per cell, the directions the loop leaves the cell in.
 * marks: per cell, directions crossed out as "no line here".
 * errors: per cell, direction bits of lines upstream marks wrong, plus
 *   16 when the pearl itself is contradicted.
 * Moves: "F<dir>,x,y" flips a line half and "M<dir>,x,y" a mark half;
 *   upstream always sends both halves of an edge, joined by ";". "H"
 *   asks the solver to fill in what it can.
 * completed, usedSolve: upstream's flags.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->shared->w, h = s->shared->h, sz = w * h;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_iarr(&j, "clues", s->shared->clues, sz);
    js_iarr(&j, "lines", s->lines, sz);
    js_iarr(&j, "marks", s->marks, sz);
    js_iarr(&j, "errors", s->errors, sz);
    js_end_obj(&j);
    return js_done(&j);
}
