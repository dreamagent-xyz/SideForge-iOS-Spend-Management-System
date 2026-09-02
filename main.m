typedef unsigned long size_t;
#define NULL ((void*)0)

typedef void* id;
typedef void* Class;
typedef void* SEL;
typedef int BOOL;

typedef struct CGPoint { double x; double y; } CGPoint;
typedef struct CGSize { double width; double height; } CGSize;
typedef struct CGRect { CGPoint origin; CGSize size; } CGRect;

extern id objc_getClass(const char *name);
extern SEL sel_registerName(const char *str);
extern id objc_msgSend(id self, SEL op, ...);
extern int UIApplicationMain(int argc, char *argv[], id principalClassName, id delegateClassName);
extern Class objc_allocateClassPair(Class superclass, const char *name, size_t extraBytes);
extern void objc_registerClassPair(Class cls);
extern BOOL class_addMethod(Class cls, SEL name, void (*imp)(void), const char *types);

static void appDidFinishLaunching(id self, SEL _cmd, id application, id launchOptions) {
    id uiScreenClass = objc_getClass("UIScreen");
    id mainScreen = ((id (*)(id, SEL))objc_msgSend)(uiScreenClass, sel_registerName("mainScreen"));
    CGRect bounds = ((CGRect (*)(id, SEL))objc_msgSend)(mainScreen, sel_registerName("bounds"));

    id uiWindowClass = objc_getClass("UIWindow");
    id window = ((id (*)(id, SEL))objc_msgSend)(uiWindowClass, sel_registerName("alloc"));
    window = ((id (*)(id, SEL, CGRect))objc_msgSend)(window, sel_registerName("initWithFrame:"), bounds);

    id uiVCClass = objc_getClass("UIViewController");
    id vc = ((id (*)(id, SEL))objc_msgSend)(uiVCClass, sel_registerName("alloc"));
    vc = ((id (*)(id, SEL))objc_msgSend)(vc, sel_registerName("init"));

    id wkConfigClass = objc_getClass("WKWebViewConfiguration");
    id config = ((id (*)(id, SEL))objc_msgSend)(wkConfigClass, sel_registerName("alloc"));
    config = ((id (*)(id, SEL))objc_msgSend)(config, sel_registerName("init"));

    id prefs = ((id (*)(id, SEL))objc_msgSend)(config, sel_registerName("preferences"));
    id nsNumberClass = objc_getClass("NSNumber");
    id nsNumberTrue = ((id (*)(id, SEL, BOOL))objc_msgSend)(nsNumberClass, sel_registerName("numberWithBool:"), 1);
    id prefKey = ((id (*)(id, SEL, const char*))objc_msgSend)(objc_getClass("NSString"), sel_registerName("stringWithUTF8String:"), "allowFileAccessFromFileURLs");
    ((void (*)(id, SEL, id, id))objc_msgSend)(prefs, sel_registerName("setValue:forKey:"), nsNumberTrue, prefKey);

    id wkClass = objc_getClass("WKWebView");
    id webView = ((id (*)(id, SEL))objc_msgSend)(wkClass, sel_registerName("alloc"));
    webView = ((id (*)(id, SEL, CGRect, id))objc_msgSend)(webView, sel_registerName("initWithFrame:configuration:"), bounds, config);

    // Make webview the root controller view directly for full edge-to-edge rendering
    ((void (*)(id, SEL, id))objc_msgSend)(vc, sel_registerName("setView:"), webView);

    // Configure scroll view: black background, no bounce, no double insetting
    id scrollView = ((id (*)(id, SEL))objc_msgSend)(webView, sel_registerName("scrollView"));
    if (scrollView) {
        ((void (*)(id, SEL, BOOL))objc_msgSend)(scrollView, sel_registerName("setBounces:"), 0);
        // UIScrollViewContentInsetAdjustmentNever = 2
        ((void (*)(id, SEL, long))objc_msgSend)(scrollView, sel_registerName("setContentInsetAdjustmentBehavior:"), 2);
    }

    id uiColorClass = objc_getClass("UIColor");
    id blackColor = ((id (*)(id, SEL))objc_msgSend)(uiColorClass, sel_registerName("blackColor"));
    ((void (*)(id, SEL, id))objc_msgSend)(webView, sel_registerName("setBackgroundColor:"), blackColor);
    ((void (*)(id, SEL, BOOL))objc_msgSend)(webView, sel_registerName("setOpaque:"), 1);

    id nsBundleClass = objc_getClass("NSBundle");
    id mainBundle = ((id (*)(id, SEL))objc_msgSend)(nsBundleClass, sel_registerName("mainBundle"));
    id resPath = ((id (*)(id, SEL))objc_msgSend)(mainBundle, sel_registerName("resourcePath"));
    
    id indexFilename = ((id (*)(id, SEL, const char*))objc_msgSend)(objc_getClass("NSString"), sel_registerName("stringWithUTF8String:"), "index.html");
    id indexPath = ((id (*)(id, SEL, id))objc_msgSend)(resPath, sel_registerName("stringByAppendingPathComponent:"), indexFilename);
    
    id nsUrlClass = objc_getClass("NSURL");
    id indexURL = ((id (*)(id, SEL, id))objc_msgSend)(nsUrlClass, sel_registerName("fileURLWithPath:"), indexPath);
    id baseURL = ((id (*)(id, SEL, id, BOOL))objc_msgSend)(nsUrlClass, sel_registerName("fileURLWithPath:isDirectory:"), resPath, 1);

    ((id (*)(id, SEL, id, id))objc_msgSend)(webView, sel_registerName("loadFileURL:allowingReadAccessToURL:"), indexURL, baseURL);

    ((void (*)(id, SEL, id))objc_msgSend)(window, sel_registerName("setRootViewController:"), vc);
    ((void (*)(id, SEL))objc_msgSend)(window, sel_registerName("makeKeyAndVisible"));
}

int main(int argc, char *argv[]) {
    id nsObjClass = objc_getClass("NSObject");
    Class delegateClass = objc_allocateClassPair(nsObjClass, "SideForgeAppDelegate", 0);
    SEL didFinishSel = sel_registerName("application:didFinishLaunchingWithOptions:");
    class_addMethod(delegateClass, didFinishSel, (void (*)(void))appDidFinishLaunching, "v@:@@");
    objc_registerClassPair(delegateClass);

    id delegateName = ((id (*)(id, SEL, const char*))objc_msgSend)(objc_getClass("NSString"), sel_registerName("stringWithUTF8String:"), "SideForgeAppDelegate");
    return UIApplicationMain(argc, argv, NULL, delegateName);
}
