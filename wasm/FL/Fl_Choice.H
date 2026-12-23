#pragma once
#include "Fl.H"

class Fl_Choice : public Fl_Widget {
public:
    using Fl_Widget::Fl_Widget;
    void add(const char* item) { items_.push_back(item); }
    int value() const { return value_; }
    void value(int v) { value_ = v; }
    void textcolor(Fl_Color c) { labelColor_ = c; }
    void build(int parent) override;
    void changed(double v) override { value_ = static_cast<int>(v); }

private:
    std::vector<std::string> items_;
    int value_ = -1;
};
