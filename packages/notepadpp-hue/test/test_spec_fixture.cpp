// Loads hue-md.dll with a mock Notepad++ and Scintilla, colors every spec
// example and writes the indicator fills to a file. test/spec-fixture.mjs
// writes the input file and compares the fills with spec/tokens.json.
//
//   test_spec_fixture <hue-md.dll> <examples.txt> <fills.txt>
//
// examples.txt: for each example a line "<example> <byte length>", then the bytes.
// fills.txt:    for each example a line "E <example>", then one line
//               "F <indicator - base> <indicator value> <start> <length>" per fill.
#define UNICODE
#define _UNICODE
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdint.h>
#include <stdio.h>
#include <string>
#include <vector>
#include <fstream>
#include <sstream>

#pragma comment(lib, "user32.lib")

typedef intptr_t sptr_t;
typedef uintptr_t uptr_t;
typedef intptr_t Sci_Position;

struct NppData {
    HWND _nppHandle;
    HWND _scintillaMainHandle;
    HWND _scintillaSecondHandle;
};

struct Sci_NotifyHeader {
    void *hwndFrom;
    uptr_t idFrom;
    unsigned int code;
};

struct SCNotification {
    Sci_NotifyHeader nmhdr;
    Sci_Position position;
    int ch;
    int modifiers;
    int modificationType;
    const char *text;
    Sci_Position length;
    Sci_Position linesAdded;
    int message;
    uptr_t wParam;
    sptr_t lParam;
    Sci_Position line;
    int foldLevelNow;
    int foldLevelPrev;
    int margin;
    int listType;
    int x;
    int y;
    int token;
    Sci_Position annotationLinesAdded;
    int updated;
    int listCompletionMethod;
    int characterSource;
};

#define NPPN_READY              1001
#define NPPN_BUFFERACTIVATED    1010
#define SCI_GETLENGTH           2006
#define SCI_STYLEGETBACK        2482
#define SCI_SETINDICATORCURRENT 2500
#define SCI_SETINDICATORVALUE   2502
#define SCI_INDICATORFILLRANGE  2504
#define SCI_GETCHARACTERPOINTER 2520

struct Fill {
    int indicator;
    long long value;
    Sci_Position start;
    Sci_Position length;
};

static std::string g_doc;
static int g_indic = 0;
static long long g_value = 0;
static std::vector<Fill> g_fills;
// The mock host hands out indicators 40 to 56 (NPPM_ALLOCATEINDICATOR).
static const int kIndicBase = 40;

static LRESULT CALLBACK MockWndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_USER + 1000 + 33:   // NPPM_DMMREGASDCKDLG
            return TRUE;
        case WM_USER + 1000 + 113:  // NPPM_ALLOCATEINDICATOR
            if (wParam != 17) return FALSE;
            *reinterpret_cast<int*>(lParam) = kIndicBase;
            return TRUE;
        case SCI_GETLENGTH:
            return (LRESULT)g_doc.size();
        case SCI_GETCHARACTERPOINTER:
            return (LRESULT)g_doc.c_str();
        case SCI_STYLEGETBACK:
            return (LRESULT)RGB(255, 255, 255);
        case SCI_SETINDICATORCURRENT:
            g_indic = (int)wParam;
            return 0;
        case SCI_SETINDICATORVALUE:
            g_value = (long long)wParam;
            return 0;
        case SCI_INDICATORFILLRANGE:
            g_fills.push_back({ g_indic, g_value, (Sci_Position)wParam, (Sci_Position)lParam });
            return 0;
        default:
            return ::DefWindowProcW(hwnd, msg, wParam, lParam);
    }
}

int wmain(int argc, wchar_t **argv) {
    if (argc < 4) {
        printf("Usage: test_spec_fixture <hue-md.dll> <examples.txt> <fills.txt>\n");
        return 1;
    }
    std::ifstream in(argv[2], std::ios::binary);
    if (!in) { printf("Failed to read %ls\n", argv[2]); return 1; }
    std::ostringstream all;
    all << in.rdbuf();
    const std::string data = all.str();

    HMODULE dll = ::LoadLibraryW(argv[1]);
    if (!dll) { printf("Failed to load DLL (err=%lu)\n", ::GetLastError()); return 1; }
    typedef void (__cdecl *PFN_setInfo)(NppData);
    typedef void (__cdecl *PFN_beNotified)(SCNotification*);
    auto setInfo = (PFN_setInfo)::GetProcAddress(dll, "setInfo");
    auto beNotified = (PFN_beNotified)::GetProcAddress(dll, "beNotified");
    if (!setInfo || !beNotified) { printf("Missing plugin export\n"); return 1; }

    WNDCLASSW wc = { 0 };
    wc.lpfnWndProc = MockWndProc;
    wc.hInstance = ::GetModuleHandleW(nullptr);
    wc.lpszClassName = L"MockScintillaFixture";
    ::RegisterClassW(&wc);
    HWND sci = ::CreateWindowW(L"MockScintillaFixture", L"", 0, 0, 0, 100, 100, nullptr, nullptr, wc.hInstance, nullptr);
    setInfo({ sci, sci, sci });

    SCNotification scn = { 0 };
    scn.nmhdr.code = NPPN_READY;
    beNotified(&scn);

    FILE *out = nullptr;
    if (_wfopen_s(&out, argv[3], L"wb") != 0 || !out) { printf("Failed to write %ls\n", argv[3]); return 1; }

    size_t pos = 0;
    int count = 0;
    while (pos < data.size()) {
        size_t eol = data.find('\n', pos);
        if (eol == std::string::npos) break;
        int example = 0;
        long long len = 0;
        if (sscanf_s(data.substr(pos, eol - pos).c_str(), "%d %lld", &example, &len) != 2) break;
        pos = eol + 1;
        if (pos + (size_t)len > data.size()) { printf("Truncated input\n"); return 1; }
        g_doc = data.substr(pos, (size_t)len);
        pos += (size_t)len;

        g_fills.clear();
        g_value = 0;
        scn = SCNotification();
        scn.nmhdr.code = NPPN_BUFFERACTIVATED;
        beNotified(&scn);

        fprintf(out, "E %d\n", example);
        for (const auto &f : g_fills) {
            fprintf(out, "F %d %lld %lld %lld\n", f.indicator - kIndicBase, f.value, (long long)f.start, (long long)f.length);
        }
        count++;
    }
    fclose(out);
    printf("Colored %d spec examples\n", count);
    return count > 0 ? 0 : 1;
}
