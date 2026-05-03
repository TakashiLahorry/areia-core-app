import { ApiClient, CRUDService } from "./api";

export class UploadService extends CRUDService<FormData> {
    constructor(client: ApiClient) {
        super(client, "/upload");
    }

    async uploadImage(formData: FormData) {
        return this.client.post(`${this.endpoint}`, {
            body: formData,
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
    }

    async deleteImage(id: string) {
        return this.client.delete(`${this.endpoint}/${id}`);
    }
}