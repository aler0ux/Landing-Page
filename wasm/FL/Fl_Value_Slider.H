#pragma once
#include "Fl.H"

class Fl_Value_Slider : public Fl_Widget {
public:
    using Fl_Widget::Fl_Widget;
    void bounds(double lo, double hi) { lo_ = lo; hi_ = hi; }
    void step(double s) { step_ = s; }
    double value() const { return value_; }
    void value(double v) { value_ = v; }
    void textcolor(Fl_Color c) { labelColor_ = c; }
    void build(int parent) override;
    void changed(double v) override { value_ = v; }

private:
    double lo_ = 0, hi_ = 1, step_ = 0, value_ = 0;
};
