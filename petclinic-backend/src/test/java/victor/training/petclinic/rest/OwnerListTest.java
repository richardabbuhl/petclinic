package victor.training.petclinic.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import victor.training.petclinic.domain.Owner;
import victor.training.petclinic.domain.Pet;
import victor.training.petclinic.repository.OwnerRepository;
import victor.training.petclinic.repository.PetRepository;
import victor.training.petclinic.repository.PetTypeRepository;

@SpringBootTest
@AutoConfigureEmbeddedDatabase(provider = AutoConfigureEmbeddedDatabase.DatabaseProvider.ZONKY)
@AutoConfigureMockMvc
@WithMockUser(roles = "OWNER_ADMIN")
class OwnerListTest {
    @Autowired
    MockMvc mockMvc;
    @Autowired
    OwnerRepository ownerRepository;
    @Autowired
    PetRepository petRepository;
    @Autowired
    PetTypeRepository petTypeRepository;

    final ObjectMapper mapper = new ObjectMapper();

    @Test
    void defaultsToFirstPageOfTenSortedByNameWithTiesBrokenByFirstName() throws Exception {
        for (int i = 0; i < 11; i++) {
            owner("First" + (char) ('K' - i), "Potter", "City");
        }

        JsonNode page = list("");

        assertThat(page.get("page").asInt()).isZero();
        assertThat(page.get("size").asInt()).isEqualTo(10);
        assertThat(page.get("totalElements").asLong()).isEqualTo(11);
        assertThat(firstNames(page)).hasSize(10).startsWith("FirstA", "FirstB").endsWith("FirstJ");
    }

    @Test
    void consecutivePagesOfTiedOwnersNeitherRepeatNorSkipAnyone() throws Exception {
        for (int i = 0; i < 7; i++) {
            owner("Harry", "Potter", "London");
        }

        List<String> ids = ids(list("?size=5&page=0"));
        ids.addAll(ids(list("?size=5&page=1")));

        assertThat(ids).hasSize(7).doesNotHaveDuplicates();
    }

    @Test
    void sortsByCityDescending() throws Exception {
        owner("A", "Smith", "Berlin");
        owner("B", "Jones", "Zurich");
        owner("C", "Brown", "Madrid");

        assertThat(cities(list("?sort=city,desc"))).containsExactly("Zurich", "Madrid", "Berlin");
    }

    @Test
    void sortsByNameDescending() throws Exception {
        owner("A", "Brown", "X");
        owner("B", "Smith", "X");

        assertThat(lastNames(list("?sort=name,desc"))).containsExactly("Smith", "Brown");
    }

    @Test
    void accentedNamesSortWithTheirBaseLetter() throws Exception {
        owner("Ł", "Wensleydale", "X");
        owner("Ł", "Śliwiński", "X");
        owner("Ł", "Scamander", "X");

        assertThat(lastNames(list(""))).containsExactly("Scamander", "Śliwiński", "Wensleydale");
    }

    @Test
    void totalCountsOnlyOwnersMatchingTheLastNamePrefix() throws Exception {
        owner("Betty", "Davis", "X");
        owner("Harold", "Davis", "X");
        owner("George", "Franklin", "X");

        JsonNode page = list("?lastName=Dav&size=5");

        assertThat(page.get("totalElements").asLong()).isEqualTo(2);
        assertThat(lastNames(page)).containsExactly("Davis", "Davis");
    }

    @Test
    void includesEachOwnersPets() throws Exception {
        Owner owner = owner("Jean", "Coleman", "X");
        Pet pet = new Pet();
        pet.setName("Samantha");
        pet.setBirthDate(LocalDate.of(2020, 3, 15));
        pet.setType(petTypeRepository.findAll().get(0));
        owner.addPet(pet);
        petRepository.save(pet);

        JsonNode page = list("");

        assertThat(page.at("/content/0/pets/0/name").asText()).isEqualTo("Samantha");
    }

    @ParameterizedTest
    @ValueSource(strings = {"size=7", "size=100", "page=-1", "sort=address,asc", "sort=name,up", "sort=telephone"})
    void rejectsUnsupportedPagingOrSort(String query) throws Exception {
        mockMvc.perform(get("/api/owners?" + query)).andExpect(status().isBadRequest());
    }

    private Owner owner(String firstName, String lastName, String city) {
        Owner owner = TestData.anOwner();
        owner.setFirstName(firstName);
        owner.setLastName(lastName);
        owner.setCity(city);
        return ownerRepository.save(owner);
    }

    private JsonNode list(String query) throws Exception {
        String json = mockMvc.perform(get("/api/owners" + query))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(json);
    }

    private static List<String> firstNames(JsonNode page) {
        return field(page, "firstName");
    }

    private static List<String> lastNames(JsonNode page) {
        return field(page, "lastName");
    }

    private static List<String> cities(JsonNode page) {
        return field(page, "city");
    }

    private static List<String> ids(JsonNode page) {
        return field(page, "id");
    }

    private static List<String> field(JsonNode page, String name) {
        List<String> values = new ArrayList<>();
        page.get("content").forEach(owner -> values.add(owner.get(name).asText()));
        return values;
    }
}
