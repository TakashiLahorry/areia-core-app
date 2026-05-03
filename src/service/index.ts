import { apiClient } from "./api";
import { CategoryService } from "./category.service";
import { CustomerService } from "./customer.service";
import { OrderService } from "./order.service";
import { ProductVariantService } from "./product-variant";
import { ProductService } from "./product.service";
import { StoreService } from "./store.service";
import { UploadService } from "./upload.service";

const storeService = new StoreService(apiClient);
const categoryService = new CategoryService(apiClient);
const customerService = new CustomerService(apiClient);
const productService = new ProductService(apiClient);
const productVariantService = new ProductVariantService(apiClient);
const orderService = new OrderService(apiClient);
const uploadService = new UploadService(apiClient);

export {
    storeService,
    categoryService,
    customerService,
    productService,
    productVariantService,
    orderService,
    uploadService,
};
