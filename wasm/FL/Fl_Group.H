#pragma once
#include "Fl.H"

class Fl_Group : public Fl_Widget {
public:
    Fl_Group(int x, int y, int w, int h, const char* label = nullptr);
    void end();
    void add(Fl_Widget* child) { children_.push_back(child); }
    int children() const { return static_cast<int>(children_.size()); }
    Fl_Widget* child(int i) const { return children_[static_cast<size_t>(i)]; }
    void resizable(Fl_Widget*) {}
    void build(int parent) override;

private:
    Fl_Group* parent_;
    std::vector<Fl_Widget*> children_;
};
