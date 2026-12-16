export class ApiResponse {
    constructor(statusCode, message, data = null) {
        this.statusCode = statusCode;
        this.message = message;
        this.error = false;
        this.success = true;
        this.data = data;
    }
}