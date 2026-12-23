#pragma once
#include "Fl_Group.H"

class Fl_Double_Window : public Fl_Group {
public:
    Fl_Double_Window(int w, int h, const char* title) : Fl_Group(0, 0, w, h, title) {}
    void show(int, char**) { build(0); }
};
