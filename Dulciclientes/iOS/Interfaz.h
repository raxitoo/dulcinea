// Declaraciones mínimas para revisar el binario arm64 fuera de macOS.
// En Xcode se usan las cabeceras del SDK oficial.
typedef _Bool BOOL;
#define YES ((_Bool)1)
typedef struct {double x,y,width,height;} CGRect;
@class NSString,NSDictionary,UIApplication,UIViewController;
@protocol UIApplicationDelegate @end
__attribute__((objc_root_class)) @interface NSObject
+(instancetype)alloc;
+(instancetype)new;
@end
@interface UIResponder:NSObject @end
@interface UIView:UIResponder
@property CGRect bounds;
-(instancetype)initWithFrame:(CGRect)r;
@end
@interface UIWindow:UIView
@property(strong) UIViewController *rootViewController;
-(void)makeKeyAndVisible;
@end
@interface UIScreen:NSObject
+(UIScreen*)mainScreen;
@property(readonly) CGRect bounds;
@end
@interface UIViewController:UIResponder
@property(strong) UIView *view;
@end
@interface NSURL:NSObject
-(NSURL*)URLByDeletingLastPathComponent;
@end
@interface NSBundle:NSObject
+(NSBundle*)mainBundle;
-(NSURL*)URLForResource:(NSString*)s withExtension:(NSString*)e;
@end
@interface WKWebViewConfiguration:NSObject
@property BOOL allowsInlineMediaPlayback;
@property unsigned long mediaTypesRequiringUserActionForPlayback;
@end
@interface WKWebView:UIView
@property BOOL allowsBackForwardNavigationGestures;
-(instancetype)initWithFrame:(CGRect)r configuration:(WKWebViewConfiguration*)c;
-(id)loadFileURL:(NSURL*)file allowingReadAccessToURL:(NSURL*)base;
@end
extern int UIApplicationMain(int,char**,NSString*,NSString*);
