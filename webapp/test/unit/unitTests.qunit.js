/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"com/ht/rf/hu/mobile/handlingunit/test/unit/AllTests"
	], function () {
		QUnit.start();
	});
});
