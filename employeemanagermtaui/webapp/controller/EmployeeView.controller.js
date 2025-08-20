sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "sap/m/MessageToast"
], (Controller, Filter, FilterOperator, Spreadsheet, MessageToast) => {
    "use strict";

    return Controller.extend("employeemanagermtaui.controller.EmployeeView", {
        // Configurations to fetch data from the backend and get user priviliges
        onBeforeRendering() {
            let oConfig = {
                metadataUrlParams: {},
                json: true,
                loadMetadataAsync: true,
                defaultBindingMode: "TwoWay",
                defaultCountMode: "Inline",
                defaultUpdateMethod: "PUT",
                defaultOperationMode: "Server",
                useBatch: true
            };
            this.oDataModel = new sap.ui.model.odata.v2.ODataModel("/api/odata/v2/empsrv", oConfig);
            this.getView().setModel(this.oDataModel);
            this.oDataModel.attachMetadataFailed(function () {
                MessageToast.show("metadataLoadingFailed");
            });
            // AJAX call to get user priviliges
            $.ajax({
                method: "GET",
                url: "/api/odata/v2/empsrv/getUserPrivileges",
                success: (response) => {
                    let adminPrivilege = response.d.getUserPrivileges.isAdmin
                    console.log("Admin Privilege", adminPrivilege);
                    adminPrivilege = true;//setting Admin privileges manually
                    this.byId("uploadBtn").setEnabled(adminPrivilege)
                },
                error: (oError) => {
                    console.log("Error Fetching Privileges error fallback ", oError.responseText);
                }
            });

        },
        // Handler for the search functionality
        onSearch() {
            // Fetch data binded to table
            const oTable = this.byId("EmployeeTable");
            const oBinding = oTable.getBinding("items");
            const oView = this.getView();
            const aFilters = [];

            // This function returns the value from filter input fields
            function getFieldValue(fieldId) {
                return oView.byId(fieldId).getValue().trim().toLowerCase();
            }
            //Array to map filter input to property in table 
            const aStringFields = [
                { id: "filterEmpId", path: "EMPLOYEE_ID" },
                { id: "filterFirstName", path: "FIRST_NAME" },
                { id: "filterLastName", path: "LAST_NAME" },
                { id: "filterEmail", path: "EMAIL" },
                { id: "filterStatus", path: "EMP_STATUS_NAME" },
                { id: "filterDegree", path: "DEGREE" },
                { id: "filterUniversity", path: "UNIVERSITY" },
                { id: "filterGradYear", path: "GRADUATION_YEAR" },
            ];

            //String fields use Contains operator
            aStringFields.forEach(field => {
                const val = getFieldValue(field.id);
                if (val) {
                    if (field.id == "filterStatus") {
                        aFilters.push(new Filter({
                            path: field.path,
                            operator: FilterOperator.EQ,
                            value1: val,
                            caseSensitive: false
                        })
                        );
                    }
                    else {
                        aFilters.push(new Filter({
                            path: field.path,
                            operator: FilterOperator.Contains,
                            value1: val,
                            caseSensitive: false
                        })
                        );
                    }
                }
            });

            //Date field with seperate Equality operator
            const DOB = getFieldValue("filterDOB");
            if (DOB) {
                aFilters.push(new Filter(
                    "DATE_OF_BIRTH", FilterOperator.EQ, DOB
                ));
            }

            const SCD = getFieldValue("filterStatusDate");
            if (SCD) {
                aFilters.push(new Filter(
                    "STATUS_CHANGED_DATE", FilterOperator.EQ, SCD
                ));
            }

            oBinding.filter(aFilters, "Application");
        },
        // Handler for the reset filter functionality
        onReset() {
            const v = this.getView();
            // Reset the input fields
            ["filterEmpId", "filterFirstName", "filterLastName", "filterEmail",
                "filterStatus", "filterDegree", "filterUniversity", "filterGradYear",
                "filterDOB", "filterStatusDate"
            ].forEach(id => v.byId(id).setValue(""));

            // Passing empty filter array to remove filters
            this.byId("EmployeeTable").getBinding("items").filter([], "Application");
        },
        // Handler for the download data functionality
        onDownloadData() {
            var oTable = this.byId("EmployeeTable");
            var oBinding = oTable.getBinding("items");

            // Push data of every row as an object
            var aData = oBinding.getContexts().map(function (oContext) {
                var oObj = oContext.getObject();

                // Convert Status name to Status ID
                switch (oObj.EMP_STATUS_NAME) {
                    case "Active":
                        oObj.EMP_STATUS_NAME = "1";
                        break;
                    case "On_Notice":
                        oObj.EMP_STATUS_NAME = "2";
                        break;
                    case "Inactive":
                        oObj.EMP_STATUS_NAME = "3";
                        break;
                    default:
                        oObj.EMP_STATUS_NAME = "";
                }
                return oObj;
            });
            // Array to bind columns to respective fields
            var aColumns = [
                { label: "EMPLOYEE_ID", property: "EMPLOYEE_ID" },
                { label: "FIRST_NAME", property: "FIRST_NAME" },
                { label: "LAST_NAME", property: "LAST_NAME" },
                { label: "EMAIL", property: "EMAIL" },
                { label: "DATE_OF_BIRTH", property: "DATE_OF_BIRTH" },
                { label: "EMPLOYEE_STATUS_ID", property: "EMP_STATUS_NAME" },
                { label: "STATUS_CHANGED_DATE", property: "STATUS_CHANGED_DATE" },
                { label: "DEGREE", property: "DEGREE" },
                { label: "UNIVERSITY", property: "UNIVERSITY" },
                { label: "GRADUATION_YEAR", property: "GRADUATION_YEAR" }
            ];
            // Create a excel file
            var oSheet = new Spreadsheet({
                workbook: { columns: aColumns },
                dataSource: aData,
                fileName: "EmployeeDetails.xlsx"
            });
            // Destroy excel file to free up resources
            oSheet.build().finally(function () {
                oSheet.destroy();
            });
        },
        // Handler for the download template functionality
        onDownloadTemplate() {
            //Excel file without data for tempate
            const aData = [{ EMPLOYEE_ID: "" }]; // Empty array to avoid warning
            //Array to bind columns to respective fields
            var aColumns = [
                { label: "EMPLOYEE_ID", property: "EMPLOYEE_ID" },
                { label: "FIRST_NAME", property: "FIRST_NAME" },
                { label: "LAST_NAME", property: "LAST_NAME" },
                { label: "EMAIL", property: "EMAIL" },
                { label: "DATE_OF_BIRTH", property: "DATE_OF_BIRTH" },
                { label: "EMPLOYEE_STATUS_ID", property: "EMP_STATUS_NAME" },
                { label: "STATUS_CHANGED_DATE", property: "STATUS_CHANGED_DATE" },
                { label: "DEGREE", property: "DEGREE" },
                { label: "UNIVERSITY", property: "UNIVERSITY" },
                { label: "GRADUATION_YEAR", property: "GRADUATION_YEAR" }
            ];
            // Creating an empty excel file
            var oSheet = new Spreadsheet({
                workbook: { columns: aColumns },
                dataSource: aData,
                fileName: "EmployeeTemplate.xlsx"
            });
            // Destroy excel file to free up resources
            oSheet.build().finally(function () {
                oSheet.destroy();
            });
        },
        // Handler for the upload functionality
        onUploadData() {
            const oFileUploader = this.byId("fileUploader");
            const oFile = oFileUploader.oFileUpload.files[0];

            if (!oFile) {
                MessageToast.show("No file selected");
                return;
            }

            const reader = new FileReader();
            // Function to read data from excel file
            reader.onload = (e) => {
                try {
                    // Converting excel to Uint8Array
                    const data = new Uint8Array(e.target.result);
                    // Fetch data from all the sheets in excel
                    const workbook = XLSX.read(data, { type: "array" });
                    // Get first sheet in excel
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    // Seprate rows with new line and fields with comma(,) 
                    const csv = XLSX.utils.sheet_to_csv(worksheet, { FS: ",", RS: "\n" });

                    MessageToast.show("File read, uploading...");

                    $.ajax({
                        url: "/api/odata/v2/empsrv/uploadData",
                        method: "POST",
                        contentType: "application/json",
                        data: JSON.stringify({ csv: csv }),
                        success: (aResponse) => {

                            const oLogModel = new sap.ui.model.json.JSONModel({ logs: aResponse.d.results });
                            this.byId("UploadLogsTable").setModel(oLogModel, "logsModel");
                            this.byId("UploadLogsTable").setVisible(true);
                            const oTable = this.byId("EmployeeTable");
                            if (oTable) {
                                const oBinding = oTable.getBinding("items");
                                if (oBinding) {
                                    oBinding.refresh();
                                }
                            }


                        },
                        error: (oError) => {
                            console.error("Upload failed:", oError.responseText || oError);
                            MessageToast.show("Upload failed. See console.");

                        }
                    });


                } catch (err) {
                    console.error("XLSX parse error:", err);
                    MessageToast.show("Failed to parse file.");
                }
            };
            // Function to log error if reading excel file fails
            reader.onerror = (e) => {
                console.error("FileReader error:", e);
                MessageToast.show("Failed to read file.");
            };

            reader.readAsArrayBuffer(oFile);
        },
        // Handler for obsolete records removal functionality
        onDeleteOldRecords() {
            $.ajax({
                url: "/api/odata/v2/empsrv/deleteOldRecords",
                method: "POST",
                contentType: "application/json",
                success: (aResponse) => {
                    if (aResponse.d.results.length > 0) {
                        const oLogModel = new sap.ui.model.json.JSONModel({ logs: aResponse.d.results });
                        this.byId("deletedLogsTable").setModel(oLogModel, "deletedLogsModel");
                        this.byId("deletedLogsTable").setVisible(true);
                        const oTable = this.byId("EmployeeTable");
                        if (oTable) {
                            const oBinding = oTable.getBinding("items");
                            if (oBinding) {
                                oBinding.refresh();
                            }
                        }
                    }
                    else {
                        MessageToast.show("No Obsolete Records")
                    }

                },
                error: (oError) => {
                    MessageToast.show("Error Deleting Records: ", oError.responseText);
                }
            });
        }
    });
});