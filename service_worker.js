var wpAdminHide = {
    addD: function (domain) {
        var data = {};
        data[domain] = true;
        chrome.storage.sync.set(data, function () {
            console.log(domain, "added to storage, admin bar removed.");
        });
    },
    remD: function (domain) {
        chrome.storage.sync.remove(domain, function () {
            console.log(domain, "removed from storage, admin bar restored.");
        });
    },
    chkD: function (tabId, successCallback, failureCallback) {
        chrome.tabs.get(tabId, function (tab) {
            if (tab.url.indexOf("chrome") === 0) {
                console.error("can't run on chrome pages, sorry :(");
            } else {
                var domain = tab.url.split("/")[2];
                chrome.storage.sync.get(domain, function (items) {
                    if (items[domain]) {
                        successCallback(domain);
                    } else {
                        failureCallback(domain);
                    }
                });
            }
        });
    },
    removeBar: function (tabId) {
        chrome.scripting.insertCSS({
            target: { tabId: tabId },
            css: `
        #wpadminbar { display: none !important; }
        html { margin-top: 0px !important; padding-top: 0px !important; }
        body.admin-bar { margin-top: 0px !important; padding-top: 0px !important; }
      `
        }, function () {
            wpAdminHide.toggleIcon(true, tabId);
        });
    },
    restoreBar: function (tabId) {
        // To "restore" in MV3 with insertCSS, we might need to removeCSS or just reload.
        // However, removeCSS requires the exact same CSS string.
        // Alternatively, we can just remove the CSS we added.
        chrome.scripting.removeCSS({
            target: { tabId: tabId },
            css: `
        #wpadminbar { display: none !important; }
        html { margin-top: 0px !important; padding-top: 0px !important; }
        body.admin-bar { margin-top: 0px !important; padding-top: 0px !important; }
      `
        }, function () {
            wpAdminHide.toggleIcon(false, tabId);
        });
    },
    toggleIcon: function (state, tabId) {
        if (state) {
            chrome.action.setIcon({
                tabId: tabId,
                path: {
                    19: "img/icon19_1.png",
                    38: "img/icon38_1.png"
                }
            });
        } else {
            chrome.action.setIcon({
                tabId: tabId,
                path: {
                    19: "img/icon19_0.png",
                    38: "img/icon38_0.png"
                }
            });
        }
    }
};

chrome.action.onClicked.addListener(function (tab) {
    wpAdminHide.chkD(tab.id, function (domain) {
        wpAdminHide.remD(domain);
        wpAdminHide.restoreBar(tab.id);
    }, function (domain) {
        wpAdminHide.addD(domain);
        wpAdminHide.removeBar(tab.id);
    });
});

var updateBrowserIcon = function (tabId) {
    wpAdminHide.chkD(tabId, function () {
        wpAdminHide.toggleIcon(true, tabId);
    }, function () {
        wpAdminHide.toggleIcon(false, tabId);
    });
};

chrome.tabs.onActivated.addListener(function (activeInfo) {
    updateBrowserIcon(activeInfo.tabId);
});

chrome.windows.onFocusChanged.addListener(function (windowId) {
    if (windowId === chrome.windows.WINDOW_ID_NONE) return;
    chrome.tabs.query({ windowId: windowId, active: true }, function (tabs) {
        if (tabs && tabs[0]) {
            updateBrowserIcon(tabs[0].id);
        }
    });
});

chrome.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
    if (changeInfo.status === 'complete') {
        wpAdminHide.chkD(tabId, function () {
            wpAdminHide.removeBar(tabId);
        }, function () {
            // Do nothing
        });
    }
});