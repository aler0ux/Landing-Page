#pragma once
#include "Fl.H"

void fl_color(Fl_Color c);
void fl_font(int face, int size);
void fl_rect(int x, int y, int w, int h);
void fl_rectf(int x, int y, int w, int h);
void fl_line(int x0, int y0, int x1, int y1);
void fl_draw(const char* text, int x, int y, int w, int h, Fl_Align align);
void fl_begin_polygon();
void fl_end_polygon();
void fl_begin_loop();
void fl_end_loop();
void fl_vertex(double x, double y);
