@fixture:default
Feature: Search owners by last name
  As a clinic user
  I want to filter owners by typing part of a last name
  So that I can quickly find the owners I care about

  Background:
    Given the clinic has these owners
      | Harry Potter   |
      | Beatrix Potter |

  Scenario Outline: Filter owners by a case-sensitive prefix of the last name
    When I open the owners page
    And I search owners for "<search>"
    Then exactly these owners are listed: "<owners>"

    Examples:
      | search | owners                       |
      | Potter | Harry Potter, Beatrix Potter |
      | Pot    | Harry Potter, Beatrix Potter |
      | otter  |                              |
      | Harry  |                              |
      | potter |                              |
      | Zzzz   |                              |

  @generate_sequence
  Scenario: Searching with an empty last name lists the first page of all owners
    When I open the owners page
    And I search owners for ""
    Then the first page of owners by name is listed

  Scenario: Page through the owners, sorted by name
    When I open the owners page
    And I show 5 owners per page
    And I go to the next page
    Then the owners listed are, in order: "John Dolittle, Argus Filch, Mister Geppetto, Hermione Granger, Rubeus Hagrid"
    When I reload the page
    Then the owners listed are, in order: "John Dolittle, Argus Filch, Mister Geppetto, Hermione Granger, Rubeus Hagrid"

  Scenario: Sort the owners by city, then reverse it
    When I open the owners page
    And I search owners for "Potter"
    And I sort owners by city
    Then the owners listed are, in order: "Harry Potter, Beatrix Potter"
    When I sort owners by city
    Then the owners listed are, in order: "Beatrix Potter, Harry Potter"
