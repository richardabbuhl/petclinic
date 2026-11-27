package victor.training.petclinic.rest.dto;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "One page of owners, in the requested order.")
public record OwnerPageDto(
        @Schema(requiredMode = Schema.RequiredMode.REQUIRED) List<OwnerDto> content,
        @Schema(requiredMode = Schema.RequiredMode.REQUIRED, example = "0",
                description = "0-based page index") int page,
        @Schema(requiredMode = Schema.RequiredMode.REQUIRED, example = "10") int size,
        @Schema(requiredMode = Schema.RequiredMode.REQUIRED, example = "42",
                description = "Owners matching the filter, across all pages") long totalElements) {
}
