// Damped 2D wave equation for the home page mesh, built on Numerical-PDE.
//
// From Numerical-PDE:  pde::PDE::wave (the equation), cmp::CSRMatrix (the operator and its matvec).
// New in this file:    the rectangular grid, the time stepping, the damping, and the exports.
//
// Units are grid cells and time steps: dx = 1 and wave speed = 1, so dt equals the Courant number.
#include <algorithm>
#include <cmath>
#include <vector>

#include "compare/CSRMatrix.hpp"
#include "core/Operator.hpp"

namespace {

struct Source { double index, amp, omega; };

int nx, ny;
long t;
cmp::CSRMatrix L;                       // discrete Laplacian; boundary rows are empty (u = 0 there)
std::vector<double> u, prev, next, Lu, sponge;
std::vector<Source> sources;
std::vector<unsigned char> walls;       // empty when there are none

void assemble() {
    const pde::PDE wave = pde::PDE::wave(2, pde::num(1.0));
    std::vector<cmp::Triplet> entries;
    entries.reserve(size_t(nx) * ny * 6);
    for (int y = 1; y < ny - 1; y++) for (int x = 1; x < nx - 1; x++) {
        const double at[2] = {double(x), double(y)};
        const int i = y * nx + x;
        for (int axis = 0; axis < 2; axis++) {
            const double c = pde::eval(*wave.spatial.coefficient(pde::MultiIndex::d2(axis)), pde::Env{at, 2, 0.0});
            const int s = axis == 0 ? 1 : nx;
            entries.push_back({i, i - s, c});
            entries.push_back({i, i, -2 * c});
            entries.push_back({i, i + s, c});
        }
    }
    L = cmp::CSRMatrix::fromTriplets(nx * ny, std::move(entries));
}

}  // namespace

extern "C" {

void wave_resize(int width, int height) {
    nx = width; ny = height; t = 0;
    const size_t n = size_t(nx) * ny;
    u.assign(n, 0); prev.assign(n, 0); next.assign(n, 0); sponge.assign(n, 0);
    walls.clear();
    // Extra damping near the edges, so waves leave instead of reflecting.
    const int w = 14;
    for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) {
        const int d = std::min({x, y, nx - 1 - x, ny - 1 - y});
        if (d < w) sponge[y * nx + x] = 0.25 * std::pow(double(w - d) / w, 2);
    }
    assemble();
}

double* wave_data() { return u.data(); }

// JavaScript writes sources and walls straight into these buffers.
Source* wave_sources(int count) { sources.resize(count); return sources.data(); }
unsigned char* wave_walls(int count) { walls.resize(count); return walls.data(); }

void wave_step(int steps, double courant, double damping, int absorb) {
    // Stability in 2D needs courant <= 1/sqrt(2), about 0.707.
    const double dt2 = std::pow(std::min(courant, 0.7), 2);
    for (int k = 0; k < steps; k++) {
        L.matvec(u, Lu);
        for (int y = 1; y < ny - 1; y++) for (int x = 1; x < nx - 1; x++) {
            const int i = y * nx + x;
            if (!walls.empty() && walls[i]) { next[i] = 0; continue; }
            const double g = damping + (absorb ? sponge[i] : 0);
            next[i] = (2 * u[i] - (1 - g) * prev[i] + dt2 * Lu[i]) / (1 + g);
        }
        t++;
        for (const Source& s : sources)
            if (s.index >= 0 && s.index < next.size()) next[size_t(s.index)] += s.amp * std::sin(s.omega * t);
        std::swap(prev, u);
        std::swap(u, next);
    }
}

void wave_drop(int cx, int cy, double r, double amp) {
    const int R = int(std::ceil(r * 3));
    for (int y = std::max(1, cy - R); y <= std::min(ny - 2, cy + R); y++)
        for (int x = std::max(1, cx - R); x <= std::min(nx - 2, cx + R); x++) {
            const int i = y * nx + x;
            if (!walls.empty() && walls[i]) continue;
            const double b = amp * std::exp(-(std::pow(x - cx, 2) + std::pow(y - cy, 2)) / (r * r));
            u[i] += b; prev[i] += b;
        }
}

}
