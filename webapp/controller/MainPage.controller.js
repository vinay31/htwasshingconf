sap.ui.define([
    "sap/ui/core/mvc/Controller",
    'sap/ui/model/json/JSONModel'
], (Controller, JSONModel) => {
    "use strict";

    return Controller.extend("com.ht.rf.hu.mobile.handlingunit.controller.MainPage", {
        onInit() {
            this.getView().setModel(new JSONModel({
                isVisible: false,
                isEditable: false
                // oMsgVisible:false
            }), "oVM");

            this.getView().setModel(new JSONModel(), "oItemData");
            this.getView().setModel(new JSONModel(), "oHUStorage");
            this.getView().setModel(new JSONModel(), "oStockData");

            this.oItemModel = this.getView().getModel("oItemData");
            this.oVMModel = this.getView().getModel("oVM");
            this.oHUStorageModel = this.getView().getModel("oHUStorage");
            this.oStockModel = this.getView().getModel("oStockData");

            //OData Error Capture
            this.oItemModel.attachRequestCompleted(e => {
                const error = e.getParameter("error");
                if (!error) return;
                MessageBox.error(error.message);
            });
            this.oHUStorageModel.attachRequestCompleted(e => {
                const error = e.getParameter("error");
                if (!error) return;
                MessageBox.error(error.message);
            });
            this.oStockModel.attachRequestCompleted(e => {
                const error = e.getParameter("error");
                if (!error) return;
                MessageBox.error(error.message);
            });

        },
        onChangeHU: async function (oEvent) {
            var iHandleUnitNum, oHUData, oHUStorageData, oStockData, oMatData;
            iHandleUnitNum = oEvent.getParameter("value");
            try {
                if (iHandleUnitNum !== "") {
                    this.oVMModel.setProperty("/isVisible", true);
                    oHUData = await this._loadItemData(iHandleUnitNum, "1050");

                    // locad Material Data 
                    if (oHUData) {
                        this.oItemModel.setData(oHUData);
                        oMatData = await this._loadMaterialData(oHUData.Material, "EN");
                        this.oItemModel.setProperty("/MaterialDescription", oMatData.ProductDescription);
                        //Stock Data 
                        oStockData = await this._loadStockData(oHUData.HandlingUnitExternalID, oHUData.Warehouse, oHUData.StockItemUUID);
                        this.oStockModel.setData(oStockData);
                        //load Storage Bin Data 
                        //oHUStorageData =  await this._loadStorageData("1050","CUPPER02"); //CLEARING ZONE
                        //this.oHUStorageModel.setData(oHUStorageData);
                    }
                    else {
                        this.onPressClear();
                    }
                }
                else {
                    this.oVMModel.setProperty("/isVisible", false);
                }
            }
            catch (exception) {
                console.log(exception);
            }
        },
        onPressClear: function (oEvent) {
            this.oItemModel.setProperty("/HandlingUnitExternalID", "");
            this.oItemModel.setProperty("/Material", "");
            this.oItemModel.setProperty("/MaterialDescription", "");
            this.oItemModel.setProperty("/Batch", "");
            this.oItemModel.setProperty("/HandlingUnitQuantity", "");
            this.oItemModel.setProperty("/HandlingUnitAltUnitOfMeasure", "");
            this.oStockModel.setProperty("/StorageBin", "");
            this.oStockModel.setProperty("/StorageType", "");
            this.oHUStorageModel.setProperty("/EWMStorageBin", "");
            this.oHUStorageModel.setProperty("/EWMStorageType", "");
            this.oVMModel.setProperty("/isVisible", false);
            this.oVMModel.setProperty("/oMsgVisible", false);
            this.oVMModel.setProperty("/oMsgText", "");
        },
        _loadItemData: async function (iHU, iWarehouse) { // 300000120

            // GET HandlingUnit(HandlingUnitExternalID='300000050',Warehouse='')
            // /HandlingUnit/{HandlingUnitExternalID}/{Warehouse}/_HandlingUnitItem?$top=50", null, true, "GET", null, false, sHeaders);
            // /HandlingUnit/300000120/1050/_HandlingUnitItem
            var oModel = this.getView().getModel(), sPath;
            // Construct the path to the HandlingUnit entity set
            sPath = `/HandlingUnit/${iHU}/${iWarehouse}/_HandlingUnitItem`;

            // Construct the filter string
            //  let sFilter = `HandlingUnitExternalID eq '${iHU}'`;
            //  if (iWarehouse) {
            //      sFilter += ` and Warehouse eq '${iWarehouse}'`;
            //  }

            // Create the OData V4 list binding with the filter
            const oListBinding = oModel.bindList(sPath);

            //oModel.bindList("/HandlingUnit").filter(new sap.ui.model.Filter("HandlingUnitExternalID eq '300000120' and Warehouse eq '1050'", false))

            return new Promise((resolve, reject) => {
                oListBinding.requestContexts().then(function (aContexts) {
                    if (aContexts && aContexts.length > 0) {
                        // Assuming you expect only one Handling Unit with this ID and Warehouse
                        let oContext = aContexts[0];
                        let oHandlingUnitData = oContext.getObject();

                        resolve(oHandlingUnitData);
                    } else {
                        resolve(null); // Handling Unit not found
                    }
                }).catch(function (oError) {
                    console.error("Error fetching Handling Unit:", oError);
                    reject(oError);
                });
            });

        },
        _loadStorageData: async function (iHU, sStorageType) {

            var oModel = this.getView().getModel("warehouseBin"), sPath, oModelD, sHeaders;

            // /sap/opu/odata4/sap/api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001/WarehouseStorageBin/1050/CLEARING%20ZONE
            // Construct the path to the HandlingUnit entity set
            sPath = `/WarehouseStorageBin/${iHU}/${sStorageType}`; // WarehouseStorageBin/1050/CLEARING ZONE

            ///sap/opu/odata4/sap/api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001/WarehouseStorageBin/1050/CLEARING

            // Create the OData V4 list binding with the filter
            const oListBinding = oModel.bindContext(sPath);

            return new Promise((resolve, reject) => {
                oListBinding.requestObject().then(function (aContexts) {
                    if (aContexts) {
                        // Assuming you expect only one Handling Unit with this ID and Warehouse   
                        resolve(aContexts);
                    } else {
                        resolve(null); // Handling Unit not found
                    }
                }).catch(function (oError) {
                    console.error("Error fetching Handling Unit:", oError);
                    reject(oError);
                });
            });
        },
        _loadStockData: async function (iHU, sWH, SSItemUUID) {

            var oModel = this.getView().getModel(), sPath;

            // /HandlingUnitItem/300000160/1050/a518783e-c963-1eef-af90-df39ba4ac889/_HandlingUnit
            // Construct the path to the HandlingUnit entity set
            sPath = `/HandlingUnitItem/${iHU}/${sWH}/${SSItemUUID}/_HandlingUnit`; // WarehouseStorageBin/1050/CLEARING ZONE

            ///sap/opu/odata4/sap/api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001/WarehouseStorageBin/1050/CLEARING

            // Create the OData V4 list binding with the filter
            const oListBinding = oModel.bindContext(sPath);

            return new Promise((resolve, reject) => {
                oListBinding.requestObject().then(function (aContexts) {
                    if (aContexts) {
                        // Assuming you expect only one Handling Unit with this ID and Warehouse   
                        resolve(aContexts);
                    } else {
                        resolve(null); // Handling Unit not found
                    }
                }).catch(function (oError) {
                    console.error("Error fetching Handling Unit:", oError);
                    reject(oError);
                });
            });
        },
        onChangeDestSBin: async function (oEvent) {
            var iHandleUnitNum, oHUData, oHUStorageData, oStockData;
            iHandleUnitNum = oEvent.getParameter("value");

            if (iHandleUnitNum !== "") {
                //load Storage Bin Data 
                oHUStorageData = await this._loadStorageData("1050", iHandleUnitNum); //CLEARING ZONE
                this.oHUStorageModel.setData(oHUStorageData);
            }
            else {
                //  this.oVMModel.setProperty("/isVisible",false);
            }
        },

        ///A_ProductDescription(Product='{Product}',Language='{Language}')
        _loadMaterialData: async function (Product, Language) {

            var oModel = this.getView().getModel("API_PRODUCT_SRV"), sPath;

            // /HandlingUnitItem/300000160/1050/a518783e-c963-1eef-af90-df39ba4ac889/_HandlingUnit
            // Construct the path to the HandlingUnit entity set 100025 /A_ProductDescription(Product='100025',Language='EN')
            sPath = `/A_ProductDescription(Product='${Product}',Language='${Language}')`; // WarehouseStorageBin/1050/CLEARING ZONE

            ///sap/opu/odata4/sap/api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001/WarehouseStorageBin/1050/CLEARING

            // Create the OData V4 list binding with the filter
            // const oListBinding = oModel.bindContext(sPath);

            return new Promise((resolve, reject) => {
                oModel.read(sPath,
                    {
                        success: function (oSuccess) {
                            resolve(oSuccess);
                        },
                        error: function (oError) {
                            reject(oError);
                        }
                    }
                );
            });
        },
        onPressSave: async function (oEvent) {
            var oModel = this.getView().getModel("warehouseorder"), oPayload, oCreateCntxt, oResponse, oContext, k;
            oContext = oModel.bindList("/WarehouseTask", null, [], [], { $$getKeepAliveContext: true });
            oPayload = {
                SourceStorageBin: this.oStockModel.getProperty("/StorageBin"),
                DestinationStorageBin: this.oHUStorageModel.getProperty("/EWMStorageBin"),
                DestinationStorageType: this.oHUStorageModel.getProperty("/EWMStorageType"),
                SourceHandlingUnit: this.oItemModel.getProperty("/HandlingUnitExternalID"),
                WarehouseTaskStatus: "C",
                EWMWarehouse: '1050',
                WarehouseProcessType: 'S350' //
            };
            oCreateCntxt = oContext.create(oPayload);
            try {
                await oCreateCntxt.created();
                //WarehouseTask 
                oResponse = oCreateCntxt.getObject();
                // WarehouseTask/1050/1000002098/0/
                this.oVMModel.setProperty("/oMsgVisible", true);
                this.oVMModel.setProperty("/oMsgText", "Warehouse Task Number" + oResponse.WarehouseTask + " is created");
                this.confirmWarehouseTaskFn2(oResponse.WarehouseTask);
                console.log(oCreateCntxt.getObject());
            } catch (oErr) {
                console.error("Error fetching Handling Unit:", oErr);
            }

        },

        confirmWarehouseTaskFn: async function () {
            try {
                var oModel = this.getView().getModel("warehouseorder"), oPayload, oCreateCntxt, oResponse, oContext, k;
                oContext = oModel.bindList("/WarehouseTask", null, [], [], { $$getKeepAliveContext: true });
                oPayload = {
                    SourceStorageBin: this.oStockModel.getProperty("/StorageBin"),
                    DestinationStorageBin: this.oHUStorageModel.getProperty("/EWMStorageBin"),
                    DestinationStorageType: this.oHUStorageModel.getProperty("/EWMStorageType"),
                    SourceHandlingUnit: this.oItemModel.getProperty("/HandlingUnitExternalID"),
                    WarehouseTaskStatus: "C",
                    EWMWarehouse: '1050',
                    WarehouseProcessType: 'S350' //
                };
                var oResponse = {
                    "@odata.context": "$metadata#WarehouseTask/$entity",
                    "@odata.metadataEtag": "W/\"20250330000519\"",
                    "@odata.etag": "W/\"SADL-020250410152818C~20250410152818\"",
                    "EWMWarehouse": "1050",
                    "WarehouseTask": "1000002098",
                    "WarehouseTaskItem": "0",
                    "WarehouseOrder": "2000001629",
                    "WhseTaskCrtnUTCDateTime": "2025-04-10T15:28:18Z",
                    "WhseTaskLastChgUTCDateTime": "2025-04-10T15:28:18Z",
                    "WhseTaskConfUTCDateTime": null,
                    "ConfirmedByUser": "",
                    "WhseTaskPlannedClosingDateTime": null,
                    "WhseTaskGoodsReceiptDateTime": "2025-04-09T06:36:34Z",
                    "WarehouseTaskStatus": "",
                    "WarehouseProcessType": "S350",
                    "WarehouseProcessCategory": "3",
                    "IsHandlingUnitWarehouseTask": true,
                    "EWMHandlingUnitType": "ZP01",
                    "HandlingUnitTypeGroup": "",
                    "HomogeneousFullPalletPick": "X",
                    "EWMPutAwayPhysInvtryPlnSts": "",
                    "EWMWhseTskLowStkChkPlnSts": "",
                    "EWMPutAwayPhysInvtryExecSts": "",
                    "EWMWhseTskLowStkChkExecSts": "",
                    "Product": "600040",
                    "Batch": "0000000558",
                    "BatchChangeIsNotAllowed": false,
                    "CountryOfOrigin": "",
                    "ShelfLifeExpirationDate": null,
                    "EWMStockType": "F",
                    "EWMStockUsage": "",
                    "EWMStockOwner": "BP1000",
                    "EntitledToDisposeParty": "BP1000",
                    "WBSElementInternalID": "0",
                    "WBSElementExternalID": "",
                    "SpecialStockIdfgSalesOrder": "",
                    "SpecialStockIdfgSalesOrderItem": "0",
                    "ExecutingResource": "",
                    "WarehouseMovementsReason": "",
                    "ProductionOrder": "",
                    "EWMProductionSupplyArea": "",
                    "EWMDocumentCategory": "",
                    "EWMReferenceDocumentCategory": "",
                    "EWMDelivery": "",
                    "EWMDeliveryItem": "0",
                    "PurchasingDocument": "",
                    "PurchasingDocumentItem": "0",
                    "SalesDocument": "",
                    "SalesDocumentItem": "0",
                    "BaseUnit": "KG",
                    "EWMBaseUnitISOCode": "KGM",
                    "AlternativeUnit": "TO",
                    "EWMAlternativeUnitISOCode": "TNE",
                    "TargetQuantityInBaseUnit": "99900.000",
                    "TargetQuantityInAltvUnit": "99.900",
                    "ActualQuantityInBaseUnit": "0.000",
                    "ActualQuantityInAltvUnit": "0.000",
                    "DifferenceQuantityInBaseUnit": "0.000",
                    "DifferenceQuantityInAltvUnit": "0.000",
                    "WhseTaskNetWeightUnitOfMeasure": "KG",
                    "WhseTaskNetWeight": "0.000",
                    "WhseTaskNetVolumeUnitOfMeasure": "M3",
                    "WhseTaskNetVolume": "0.000",
                    "SourceStorageType": "Z970",
                    "SourceStorageSection": "",
                    "SourceStorageBin": "CLEARING ZONE",
                    "SourceResource": "",
                    "DestinationStorageType": "Z105",
                    "DestinationStorageSection": "",
                    "DestinationStorageBin": "CUPPER02",
                    "DestinationResource": "",
                    "WhseTaskTwoStepPickingType": "",
                    "WhseTaskTwoStepPickingRlvnce": "",
                    "ActivityArea": "Z970",
                    "SourceHandlingUnit": "300011909",
                    "DestinationHandlingUnit": "300011909",
                    "WarehouseTaskExceptionCode": "",
                    "WhseTaskSortingSequenceValue": "1",
                    "WarehouseOrderSequenceValue": 1,
                    "WarehouseOrderActivityArea": "Z970",
                    "WarehouseOrderCreationRule": "DEF",
                    "WarehouseOrderQueue": "INTERNAL",
                    "WarehouseActivityType": "INTL",
                    "EWMConsolidationGroup": "",
                    "EWMWarehouseTaskPriority": 0,
                    "CreatedByUser": "CC0000000004",
                    "EWMRoute": "",
                    "EWMCanceledWarehouseTask": "0",
                    "SerialNumberRequiredLevel": "",
                    "SAP__Messages": []
                };
            } catch (oErr) {
                console.error("Error fetching Handling Unit:", oErr);
            }
            // /WarehouseTask/{EWMWarehouse}/{WarehouseTask}/{WarehouseTaskItem}/SAP__self.ConfirmWarehouseTaskHndlgUnit
            //oResponse.WarehouseTaskItem="1"; // SAP__self.ConfirmWarehouseTaskExact
            //  var sPath2 = "/WarehouseTask/"+oResponse.EWMWarehouse+"/"+oResponse.WarehouseTask+"/"+oResponse.WarehouseTaskItem+"/SAP__self.ConfirmWarehouseTaskExact";
            // /WarehouseTask(EWMWarehouse='1050',WarehouseTask='1000002098',WarehouseTaskItem='0')/SAP__self.ConfirmWarehouseTaskHndlgUnit
            // $$httpHeaders : { "if-match" : "W/\"SADL-020250410152818C~20250410152818\""}
            // /sap/opu/odata4/sap/api_warehouse_order_task_2/srvd_a2x/sap/warehouseorder/0001/WarehouseTask(EWMWarehouse='1050',WarehouseTask='1000004703',WarehouseTaskItem='0')/SAP__self.ConfirmWarehouseTaskHndlgUnit
            var sPath2 = "/WarehouseTask(EWMWarehouse='1050',WarehouseTask='1000002098',WarehouseTaskItem='0')/SAP__self.ConfirmWarehouseTaskHndlgUnit";
            oModel.changeHttpHeaders({ "If-Match": "*" });
            var oContextCF = oModel.bindList(sPath2, null, [], [], { $$getKeepAliveContext: true });

            var oConfPayload = {
                "DestinationStorageBin": "",
                "WhseTaskExCodeDestStorageBin": "",
                "DirectWhseTaskConfIsAllowed": true
            };
            oCreateCntxt = oContextCF.create(oConfPayload);
            await oCreateCntxt.created();
            var oResponse2 = oCreateCntxt.getObject();
            console.log(oResponse2);
            //  {
            //     "DestinationStorageBin": "string",
            //     "WhseTaskExCodeDestStorageBin": "string",
            //     "DestinationResource": "string",
            //     "DirectWhseTaskConfIsAllowed": true
            //  }

        },
        confirmWarehouseTaskFn2: async function (sWTask) {
            try {
                var oModel = this.getView().getModel("warehouseorder"), oPayload, oCreateCntxt, oResponse, oContext, k;
                oContext = oModel.bindList("/WarehouseTask", null, [], [], { $$getKeepAliveContext: true });

                var SToken = oModel.mHeaders["X-CSRF-Token"];
                // /c0d7e399-b584-411d-a504-a2f457b9578d.comhtrfhumobilehandlingunit.comhtrfhumobilehandlingunit-0.0.1/
                var settings = {
                    "url": "/c0d7e399-b584-411d-a504-a2f457b9578d.comhtrfhumobilehandlingunit.comhtrfhumobilehandlingunit-0.0.1/sap/opu/odata4/sap/api_warehouse_order_task_2/srvd_a2x/sap/warehouseorder/0001/WarehouseTask(EWMWarehouse='1050',WarehouseTask='" + sWTask + "',WarehouseTaskItem='0')/SAP__self.ConfirmWarehouseTaskHndlgUnit",
                    "method": "POST",
                    "headers": {
                        "x-csrf-token": SToken,
                        "If-Match": "*",
                        "Content-Type": "application/json"
                    },
                    success: function (oResponse) {
                        //console.success('Error fetching token:'+oResponse);
                        var oText = this.oVMModel.getProperty("/oMsgText");
                        this.oVMModel.setProperty("/oMsgText", oText + " and its Confirmed");
                    }.bind(this),
                    error: function (jqXHR, textStatus, errorThrown) {
                        console.error('Error fetching token:', textStatus, errorThrown);
                    },
                    "data": JSON.stringify({
                        "DestinationStorageBin": "",
                        "WhseTaskExCodeDestStorageBin": "",
                        "DirectWhseTaskConfIsAllowed": true
                    }),
                };

                $.ajax(settings).done(function (response) {
                    console.log(response);
                });



            } catch (oErr) {
                console.error("Error fetching Handling Unit:", oErr);
            }


        },
        fecthCSRFToken: function () {

            return oToken;
        }

    });
});