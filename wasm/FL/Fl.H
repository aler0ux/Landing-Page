/*
  A small stand-in for the parts of FLTK that the Poisson window uses, so the
  window's own C++ source compiles for the browser. Controls become HTML
  elements and fl_draw calls go to a canvas. The browser side is in ui.js.
*/
#pragma once
#include <string>
#include <vector>

using Fl_Color = unsigned;  // 0xRRGGBB
using Fl_Align = unsigned;
inline Fl_Color fl_rgb_color(unsigned char r, unsigned char g, unsigned char b) { return r << 16 | g << 8 | b; }

enum : unsigned { FL_WHITE = 0xffffff };
enum { FL_NO_BOX, FL_FLAT_BOX };
enum { FL_HELVETICA, FL_HELVETICA_BOLD };
enum { FL_HOR_NICE_SLIDER = 5 };
enum { FL_RGB = 0, FL_DOUBLE = 2 };
enum : unsigned {
    FL_ALIGN_CENTER = 0, FL_ALIGN_TOP = 1, FL_ALIGN_BOTTOM = 2, FL_ALIGN_LEFT = 4,
    FL_ALIGN_RIGHT = 8, FL_ALIGN_INSIDE = 16, FL_ALIGN_WRAP = 128
};

class Fl_Group;

class Fl_Widget {
public:
    using Callback = void(Fl_Widget*, void*);

    Fl_Widget(int x, int y, int w, int h, const char* label = nullptr);
    virtual ~Fl_Widget() = default;

    int x() const { return x_; }
    int y() const { return y_; }
    int w() const { return w_; }
    int h() const { return h_; }
    virtual void resize(int x, int y, int w, int h) { x_ = x; y_ = y; w_ = w; h_ = h; }

    void box(int b) { box_ = b; }
    void type(int) {}
    void align(Fl_Align) {}
    void color(Fl_Color c) { color_ = c; }
    void selection_color(Fl_Color c) { accent_ = c; }
    void labelcolor(Fl_Color c) { labelColor_ = c; }
    void labelfont(int f) { labelFont_ = f; }
    void labelsize(int s) { labelSize_ = s; }
    void copy_label(const char* text);
    void callback(Callback* cb, void* data = nullptr) { cb_ = cb; data_ = data; }
    void redraw();

    virtual void draw() {}
    virtual void build(int parent);              // create the matching element
    virtual void changed(double) {}              // the visitor moved the control
    void fire() { if (cb_) cb_(this, data_); }

protected:
    int id_, x_, y_, w_, h_;
    int box_ = FL_NO_BOX, labelFont_ = FL_HELVETICA, labelSize_ = 14;
    Fl_Color color_ = 0, accent_ = 0, labelColor_ = 0;
    std::string label_;
    bool built_ = false;
    Callback* cb_ = nullptr;
    void* data_ = nullptr;
    void element(int parent, const char* kind);
};

namespace Fl {
inline void scheme(const char*) {}
inline void visual(int) {}
int run();
}
