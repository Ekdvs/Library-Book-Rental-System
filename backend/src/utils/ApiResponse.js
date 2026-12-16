
export class ApiResponse {
    constructor(statusCode, message, data = null, meta = null) {
        this.statusCode = statusCode;
        this.message = message;
        this.error = false;
        this.success = true;
        this.data = data;

        if (meta) {
            this.meta = meta;
        }
    }
}
