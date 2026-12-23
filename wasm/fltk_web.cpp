// C++ side of the FLTK stand-in: widget bookkeeping, and calls into ui.js.
#include <emscripten.h>

#include "FL/Fl_Choice.H"
#include "FL/Fl_Group.H"
#include "FL/Fl_Value_Slider.H"
#include "FL/fl_draw.H"

EM_JS(void, ui_element, (int id, int parent, const char* kind, const char* label, unsigned bg, unsigned fg,
                         unsigned accent, int size, int bold), {
    Module.ui.element(id, parent, UTF8ToString(kind), UTF8ToString(label), bg, fg, accent, size, bold);
});
EM_JS(void, ui_label, (int id, const char* text), { Module.ui.label(id, UTF8ToString(text)); });
EM_JS(void, ui_option, (int id, const char* text, int selected), { Module.ui.option(id, UTF8ToString(text), selected); });
EM_JS(void, ui_range, (int id, double lo, double hi, double step, double value), { Module.ui.range(id, lo, hi, step, value); });
EM_JS(void, ui_redraw, (int id), { Module.ui.redraw(id); });

EM_JS(void, gfx_color, (unsigned c), { Module.ui.color(c); });
EM_JS(void, gfx_font, (int bold, int size), { Module.ui.font(bold, size); });
EM_JS(void, gfx_rect, (int x, int y, int w, int h, int fill), { Module.ui.rect(x, y, w, h, fill); });
EM_JS(void, gfx_line, (int x0, int y0, int x1, int y1), { Module.ui.line(x0, y0, x1, y1); });
EM_JS(void, gfx_text, (const char* s, int x, int y, int w, int h, unsigned align), {
    Module.ui.text(UTF8ToString(s), x, y, w, h, align);
});
EM_JS(void, gfx_begin, (), { Module.ui.g.beginPath(); });
EM_JS(void, gfx_vertex, (double x, double y), { Module.ui.vertex(x, y); });
EM_JS(void, gfx_end, (int fill), { Module.ui.closeShape(fill); });

namespace {
std::vector<Fl_Widget*> widgets{nullptr};  // index = element id; 0 is the page
Fl_Group* current = nullptr;
}

Fl_Widget::Fl_Widget(int x, int y, int w, int h, const char* label)
    : id_(static_cast<int>(widgets.size())), x_(x), y_(y), w_(w), h_(h), label_(label ? label : "") {
    widgets.push_back(this);
    if (current) current->add(this);
}
void Fl_Widget::element(int parent, const char* kind) {
    built_ = true;
    ui_element(id_, parent, kind, label_.c_str(), color_, labelColor_, accent_, labelSize_, labelFont_ == FL_HELVETICA_BOLD);
}
void Fl_Widget::build(int parent) { element(parent, "canvas"); }  // any widget with its own draw()
void Fl_Widget::copy_label(const char* text) {
    label_ = text;
    if (built_) ui_label(id_, text);
}
void Fl_Widget::redraw() { if (built_) ui_redraw(id_); }

Fl_Group::Fl_Group(int x, int y, int w, int h, const char* label) : Fl_Widget(x, y, w, h, label), parent_(current) {
    current = this;
}
void Fl_Group::end() { current = parent_; }
void Fl_Group::build(int parent) {
    element(parent, "group");
    for (Fl_Widget* c : children_) c->build(id_);
}

void Fl_Choice::build(int parent) {
    element(parent, "choice");
    for (size_t i = 0; i < items_.size(); ++i) ui_option(id_, items_[i].c_str(), static_cast<int>(i) == value_);
}
void Fl_Value_Slider::build(int parent) {
    element(parent, "slider");
    ui_range(id_, lo_, hi_, step_, value_);
}

int Fl::run() {
    emscripten_exit_with_live_runtime();  // main()'s window stays alive; the browser runs the event loop
    return 0;
}

void fl_color(Fl_Color c) { gfx_color(c); }
void fl_font(int face, int size) { gfx_font(face == FL_HELVETICA_BOLD, size); }
void fl_rect(int x, int y, int w, int h) { gfx_rect(x, y, w, h, 0); }
void fl_rectf(int x, int y, int w, int h) { gfx_rect(x, y, w, h, 1); }
void fl_line(int x0, int y0, int x1, int y1) { gfx_line(x0, y0, x1, y1); }
void fl_draw(const char* s, int x, int y, int w, int h, Fl_Align a) { gfx_text(s, x, y, w, h, a); }
void fl_begin_polygon() { gfx_begin(); }
void fl_end_polygon() { gfx_end(1); }
void fl_begin_loop() { gfx_begin(); }
void fl_end_loop() { gfx_end(0); }
void fl_vertex(double x, double y) { gfx_vertex(x, y); }

extern "C" {
EMSCRIPTEN_KEEPALIVE void ui_changed(int id, double value) {
    widgets[static_cast<size_t>(id)]->changed(value);
    widgets[static_cast<size_t>(id)]->fire();
}
EMSCRIPTEN_KEEPALIVE void ui_draw(int id, int w, int h) {
    Fl_Widget* widget = widgets[static_cast<size_t>(id)];
    widget->resize(0, 0, w, h);
    widget->draw();
}
}
