/* State exporter for Guess. See wasm/hsjson.h. */
#include "guess.c"
#include "hsjson.h"

/*
 * nColours, nPegs, nGuesses, allowBlank, allowMultiple: the params.
 * nextGo: the row the player fills next (0-based).
 * solved: +1 won, -1 lost or revealed by Solve, 0 still playing.
 * rows: the marked guesses, oldest first: pegs (colours 1..nColours,
 *   0 for a blank) and upstream's feedback counts, place (right colour,
 *   right place) and colour (right colour, wrong place).
 * holds: per peg, whether the last guess held it for the next row.
 * solution: the hidden code, only once solved is not 0. Never before.
 * hint: upstream's suggested next guess (the first row consistent with
 *   all feedback so far), or absent when solved or too slow to compute.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    const game_params *p = &s->params;
    int i, k, nrows = s->next_go + (s->solved > 0 ? 1 : 0);
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "nColours", p->ncolours);
    js_int(&j, "nPegs", p->npegs);
    js_int(&j, "nGuesses", p->nguesses);
    js_bool(&j, "allowBlank", p->allow_blank);
    js_bool(&j, "allowMultiple", p->allow_multiple);
    js_int(&j, "nextGo", s->next_go);
    js_int(&j, "solved", s->solved);

    js_key(&j, "rows"); js_arr(&j);
    for (i = 0; i < nrows && i < p->nguesses; i++) {
        pegrow g = s->guesses[i];
        int place = 0, colour = 0;
        for (k = 0; k < g->npegs; k++) {
            if (g->feedback[k] == FEEDBACK_CORRECTPLACE) place++;
            else if (g->feedback[k] == FEEDBACK_CORRECTCOLOUR) colour++;
        }
        js_obj(&j);
        js_iarr(&j, "pegs", g->pegs, g->npegs);
        js_int(&j, "place", place);
        js_int(&j, "colour", colour);
        js_end_obj(&j);
    }
    js_end_arr(&j);

    js_key(&j, "holds"); js_arr(&j);
    for (i = 0; i < p->npegs; i++) js_bval(&j, s->holds[i]);
    js_end_arr(&j);

    if (s->solved) js_iarr(&j, "solution", s->solution->pegs, p->npegs);

    if (!s->solved) {
        /* The hint search walks up to ncolours^npegs rows: skip huge ones. */
        double space = 1;
        for (i = 0; i < p->npegs; i++) space *= p->ncolours;
        if (space <= 250000) {
            game_ui *ui = new_ui(s);
            compute_hint(s, ui);
            if (ui->markable) js_iarr(&j, "hint", ui->curr_pegs->pegs, p->npegs);
            free_ui(ui);
        }
    }

    js_end_obj(&j);
    return js_done(&j);
}
