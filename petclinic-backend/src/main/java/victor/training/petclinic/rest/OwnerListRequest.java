package victor.training.petclinic.rest;

import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import jakarta.validation.ValidationException;

/** Whitelists the Owners grid's paging and sort; client text never reaches ORDER BY. */
final class OwnerListRequest {
    static final Set<Integer> PAGE_SIZES = Set.of(5, 10, 20);

    private OwnerListRequest() {
    }

    static Pageable toPageable(int page, int size, String sort) {
        if (page < 0) {
            throw new ValidationException("page must be >= 0, was " + page);
        }
        if (!PAGE_SIZES.contains(size)) {
            throw new ValidationException("size must be one of 5, 10, 20, was " + size);
        }
        return PageRequest.of(page, size, toSort(sort));
    }

    // Each order ends in id, so tied owners keep one stable position across pages;
    // all in one direction, so a desc page is a backward scan of the same index.
    private static Sort toSort(String sort) {
        String[] parts = sort.split(",", -1);
        Sort.Direction direction = parts.length == 2 ? direction(parts[1], sort) : null;
        return switch (parts.length == 2 ? parts[0] : "") {
            case "name" -> Sort.by(direction, "lastName", "firstName", "id");
            case "city" -> Sort.by(direction, "city", "lastName", "firstName", "id");
            default -> throw invalidSort(sort);
        };
    }

    private static Sort.Direction direction(String direction, String sort) {
        return switch (direction) {
            case "asc" -> Sort.Direction.ASC;
            case "desc" -> Sort.Direction.DESC;
            default -> throw invalidSort(sort);
        };
    }

    private static ValidationException invalidSort(String sort) {
        return new ValidationException("sort must be name|city followed by ,asc or ,desc, was " + sort);
    }
}
