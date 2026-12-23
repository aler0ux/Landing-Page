#pragma once
#include "Fl.H"

class Fl_Box : public Fl_Widget {
public:
    using Fl_Widget::Fl_Widget;
    void build(int parent) override { element(parent, "box"); }
};
