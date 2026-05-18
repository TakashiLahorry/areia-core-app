import { apiClient } from "./api";
import { DocumentsService } from "./documents.service";
import { CategoryService } from "./category.service";
import { CustomerService } from "./customer.service";
import { OrderService } from "./order.service";
import { PaymentFormService } from "./payment-form.service";
import { PaymentPlanService } from "./payment-plan.service";
import { PaymentService } from "./payment.service";
import { ProductVariantService } from "./product-variant";
import { ProductService } from "./product.service";
import { StoreConfigService } from "./store-config.service";
import { StoreService } from "./store.service";
import { UploadService } from "./upload.service";
import { LicenseService } from "./license.service";
import { AccountsReceivableService } from "./accounts-receivable.service";
import { AccountsReceivableInfoService } from "./accounts-receivable-info.service";
import { StoreUsersService } from "./store-users.service";
import { StoreReplicationService } from "./store-replication.service";

const storeService = new StoreService(apiClient);
const categoryService = new CategoryService(apiClient);
const customerService = new CustomerService(apiClient);
const productService = new ProductService(apiClient);
const productVariantService = new ProductVariantService(apiClient);
const orderService = new OrderService(apiClient);
const uploadService = new UploadService(apiClient);
const storeConfigService = new StoreConfigService(apiClient);
const paymentFormService = new PaymentFormService(apiClient);
const paymentPlanService = new PaymentPlanService(apiClient);
const paymentService = new PaymentService(apiClient);
const documentsService = new DocumentsService(apiClient);
const licenseService = new LicenseService(apiClient);
const accountsReceivableService = new AccountsReceivableService(apiClient);
const accountsReceivableInfoService = new AccountsReceivableInfoService(apiClient);
const storeUsersService = new StoreUsersService(apiClient);
const storeReplicationService = new StoreReplicationService(apiClient);

export {
    storeService,
    storeConfigService,
    categoryService,
    customerService,
    productService,
    productVariantService,
    orderService,
    paymentFormService,
    paymentPlanService,
    paymentService,
    accountsReceivableService,
    accountsReceivableInfoService,
    uploadService,
    documentsService,
    licenseService,
    storeUsersService,
    storeReplicationService,
};
