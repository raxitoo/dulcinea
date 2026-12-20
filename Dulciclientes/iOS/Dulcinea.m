#ifdef CROSS
#import "Interfaz.h"
#else
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#endif
@interface Dulcinea : UIResponder <UIApplicationDelegate>
@property(strong,nonatomic) UIWindow *window;
@end
@implementation Dulcinea
- (BOOL)application:(UIApplication *)app didFinishLaunchingWithOptions:(NSDictionary *)options {
    self.window=[[UIWindow alloc] initWithFrame:[UIScreen mainScreen].bounds];
    UIViewController *controller=[UIViewController new];
    WKWebViewConfiguration *config=[WKWebViewConfiguration new];
    config.allowsInlineMediaPlayback=YES;
    config.mediaTypesRequiringUserActionForPlayback=0;
    WKWebView *page=[[WKWebView alloc] initWithFrame:self.window.bounds configuration:config];
    controller.view=page;
    self.window.rootViewController=controller;
    [self.window makeKeyAndVisible];
    page.allowsBackForwardNavigationGestures=YES;
    NSURL *home=[[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html"];
    [page loadFileURL:home allowingReadAccessToURL:[home URLByDeletingLastPathComponent]];
    return YES;
}
@end
int main(int argc,char **argv){
    @autoreleasepool {return UIApplicationMain(argc,argv,(void*)0,@"Dulcinea");}
}
