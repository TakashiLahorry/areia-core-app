export interface AddOrderItemInputDto {
    product: string;
    variant?: string;
    quantity: number;
}

export interface UpdateOrderItemInputDto {
    id: string;
    product?: string;
    variant?: string;
    quantity?: number;
}

export interface ManageOrderItemsDto {
    add?: AddOrderItemInputDto[];
    update?: UpdateOrderItemInputDto[];
    remove?: string[];
}
