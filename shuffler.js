// value at index n tells you whether pattern n has rotational symmetry. 1=90deg, 2=180deg, 4=none
let PATTERN_SYMMETRY = [1,2,4,1,1,2,4,4,1];

let global_overlap_array = construct_overlap_array(15,15,5);

//runs when worker.postMessage() is ran in main code
onmessage = function(message_data){
    console.log(message_data.data);
    worker_called(message_data.data)
}

function worker_called(parameters){

    //let grid = get_test_grid(15);

    let grid = parameters.grid;

    let cardset_results = get_cards_from_grid(grid, 50, 5,);

    let result = {
        result_type: "final",
        grid: grid,
        cardset: cardset_results.cardset,
        locations: cardset_results.locations,
    };

    let shuffle_results = shuffle_grid(cardset_results.cardset, cardset_results.locations, 15);

    result.grid = shuffle_results.initial_grid;

    postMessage(result);

    result.grid = shuffle_results.grid;

    postMessage(result);
}5

// picks 50 cards from the given grid
function get_cards_from_grid(grid, quota, card_length, trial_count = 100){

    let cardset = [];
    let cardset_locations = [];

    let colour_counts = [];
    let rotation_counts = [];
    let pattern_counts = [];
    
    let direction = getRandomInt(0,3);
    direction = 0;

    while (cardset.length < quota){

        let trial_cards = [];
        let valid_spaces = get_valid_spaces(grid.length, card_length, direction);

        try_card: while (trial_cards.length < trial_count){

            let chosen_space = valid_spaces[Math.floor(Math.random()*valid_spaces.length)];
            let new_card = get_tiles_in_direction(grid, chosen_space[0], chosen_space[1], direction, card_length);
            new_card = get_rotated_sequence(new_card, (4-direction) % 4)

            // mandatory checks on the card
            
            // If it overlaps more than <2> tiles with any other chosen card, rejects it
            for (let card of cardset){
                if (count_common_tiles(new_card, card) > 2 || count_common_tiles_reverse(new_card, card) > 2){
                    //console.log("Rejected card - too similar to one already selected.");
                    //console.log(new_card);
                    continue try_card;
                }
            }

            // Dont have <3> or more of one symbol or colour in a row
            for (let i = 0; i <= new_card.length - 3; i++){
                if ((new_card[i].colour === new_card[i+1].colour) && (new_card[i+1].colour === new_card[i+2].colour)){
                    //console.log("Rejected card - too many of one colour in a row");
                    //console.log(new_card);
                    continue try_card;
                }
                if (are_patterns_equal(new_card[i],new_card[i+1]) && are_patterns_equal(new_card[i+1],new_card[i+2])){
                    //console.log("Rejected card - too many of one pattern in a row");
                    //console.log(new_card);
                    continue try_card;
                }
            }



            trial_cards.push(new_card);

        }

        let most_points = -1;
        let best_card = null;

        for (let card of trial_cards){

            let points = 0;

            // preferred checks on the card

            // for each tile:
            for (let tile of card){
                // prefers using the least used pattern
                if (pattern_counts.indexOf(Math.min(...(pattern_counts.filter(function (x) { return x !== undefined && x != null; })))) === tile.pattern){
                    points += 3;
                }

                // prefers using the least used colour
                if (colour_counts.indexOf(Math.min(...(colour_counts.filter(function (x) { return x !== undefined && x != null; })))) === tile.colour){
                    points += 2;
                }

                // prefers using the least used rotation
                if (rotation_counts.indexOf(Math.min(...(rotation_counts.filter(function (x) { return x !== undefined && x != null; })))) === tile.rotation){
                    points += 1;
                }

            }

            

            

            // replaces best_card if it has more points
            if (points > most_points){
                best_card = card;
                most_points = points;
            }

        }

        //console.log("Most points: ");
        //console.log(most_points);

        // adds it to the array of confirmed cards
        cardset.push(best_card);
        cardset_locations.push(find_closest_sequence_in_grid(best_card, grid).instances[0]);

        // updates counts of each tile quality, for future card selection
        for (let tile of best_card){
            let qualities = [colour_counts, pattern_counts, rotation_counts];
            let attributes = [tile.colour, tile.pattern, tile.rotation];
            for (let i = 0; i < qualities.length; i++){
                if (typeof(qualities[i][attributes[i]]) !== "number"){
                    qualities[i][attributes[i]] = 1;
                } else {
                    qualities[i][attributes[i]] += 1;
                }
            }
        }

        // updates direction for next card
        direction = (direction + 1) % 4;

    }

    return {
        cardset: cardset,
        locations: cardset_locations,
    };

}

function shuffle_grid(original_cardset_tiles, original_cardset_locations, grid_size, iterations = 100){

    // constructs an array that combines cardset tiles and locations
    let original_cardset = [];
    for (let i = 0; i < original_cardset_tiles.length; i++){
        let isolated_grid = get_empty_grid(grid_size,grid_size);
        place_sequence_at(original_cardset_tiles[i], isolated_grid, original_cardset_locations[i].i, original_cardset_locations[i].j, original_cardset_locations[i].rotation);
        original_cardset.push({
            tiles: original_cardset_tiles[i],
            location: original_cardset_locations[i],
            grid: structuredClone(isolated_grid),
        })
    }

    let cardset = structuredClone(original_cardset);

    // get how much each rotation is used
    let card_rotations = cardset.map((x) => x.location.rotation);
    let rotation_counts = card_rotations.reduce(function (acc, curr) {
        return acc[curr] ? ++acc[curr] : acc[curr] = 1, acc
    }, {});

    // construct grid with all the cards on it, and the other tiles empty
    let grid = get_empty_grid(grid_size,grid_size);
    for (let k = 0; k < cardset.length; k++){
        place_sequence_at(cardset[k].tiles, grid, cardset[k].location.i, cardset[k].location.j, cardset[k].location.rotation);
    }

    //TESTING
    let initial_grid = structuredClone(grid);

    // For arbitrary iterations, pick the best transformation and enact it
    for (let k = 0; k < iterations; k++){

        console.log("Iteration " + k.toString());

        // get all possible transformations that can be made with the current grid
        let possible_transformations = [];
        for (let i = 0; i < cardset.length; i++){
            possible_transformations = possible_transformations.concat(get_possible_transformations(cardset, i, grid));
        }
        shuffle(possible_transformations);
        console.log(possible_transformations.length);

        // baseline score that a transformation must exceed to be made
        let best_score = -1;
        let best_transformation = null;

        // For each transformation, score it according to our criteria
        // If it exceeds the current best transformation, it becomes the best
        for (let transformation of possible_transformations){

            let score = 0;

            let min_rotation = 0;
            let max_rotation = 0;
            for (let i = 0; i < 4; i++){
                if (rotation_counts[i] < rotation_counts[min_rotation]){
                    min_rotation = i;
                } else if (rotation_counts[i] > rotation_counts[max_rotation]){
                    max_rotation = i;
                }
            }

            // adds the score for how good the cardset is (how different it is to the original)
            score += score_cardset(cardset, original_cardset, transformation, min_rotation, max_rotation);

            // after a certain point, starts also rating the grid on how it meets our criteria
            if (k > (iterations / 2)){
                //score += score_grid(grid, cardset, transformation, grid_size);
            }

            // if it is the best transformation found so far, it becomes the new best transformation
            if (score > best_score){

                // could implement loop protection here

                best_score = score;
                best_transformation = transformation;

            }

        }

        console.log(best_score);

        // If no transformation improves the score, stops here
        // note that if we are not checking every possible transformation, we should continue here instead.
        if (best_transformation === null){
            console.log("dead end :(");
            console.log(k);
            break;
        }

        // After this point, we should have a transformation that improves the grid
        // So we can apply it to our grid and cardset
        update_rotation_counts(rotation_counts, best_transformation, cardset);
        cardset = transform_cardset(cardset, best_transformation, grid_size);
        grid = get_grid_with_cardset(cardset);

        let result = {
            result_type: "update",
            grid: grid,
            cardset: cardset,
        };

        postMessage(result);

    }

    // Once all the iterations are complete, we should have a different grid and card set, and they should meet our criteria

    let count = 0;
    for (let a = 0; a < cardset.length; a++){
        if (cardset[a].location.rotation !== original_cardset[a].location.rotation || cardset[a].location.i !== original_cardset[a].location.i || cardset[a].location.j !== original_cardset[a].location.j){
            count += 1;
        }
    }
    console.log("DIFFERENT COUNT:" + count.toString());


    console.log(rotation_counts);

    return {
        grid: grid,
        cardset: cardset,
        initial_grid: initial_grid,
    };
}

// returns an array of transformation objects for each possible transformation of a given card
// transformation object has attribes: 
// order of transformations is not random
function get_possible_transformations(cardset, card_index, grid){

    let possible_transformations = [];

    let card = cardset[card_index];

    for (let direction = 0; direction < 4; direction++){

        // get an array of all possible [i,j] coordinates that would fit in the grid
        let valid_spaces = get_valid_spaces(grid.length, card.tiles.length, direction);

        try_transformation: for (let space of valid_spaces){

            let new_transformation = {
                card_index: card_index,
                i: space[0],
                j: space[1],
                rotation: direction,
                other_card_index: null,
            }

            // get array of all card objects overlapping the possible new location
            let overlapping_cards = get_overlapping_cards(new_transformation.i, new_transformation.j, new_transformation.rotation, cardset);

            // checks if it is swapping with a card (if there is one at the exact new location)
            let swapping_card = get_card_here(cardset, new_transformation.i, new_transformation.j, new_transformation.rotation);
            
            // if it is swapping with a card
            if (swapping_card !== null){

                // removes it from the array of overlapping cards since it doesn't matter if the tiles match or not
                overlapping_cards.splice(overlapping_cards.indexOf(swapping_card),1);

                // checks if the swapping card can go to the cards original location
                let reverse_overlapping_cards = get_overlapping_cards(card.location.i, card.location.j, card.location.rotation, cardset);
                reverse_overlapping_cards.splice(reverse_overlapping_cards.indexOf(card),1);

                let start_coords = get_tile_coords(card.location.i, card.location.j, card.location.rotation, card.tiles.length);
                let start_tiles = get_rotated_sequence(card.tiles, card.location.rotation);
                for (let i = 0; i < start_coords.length; i++){
                    for (let c of reverse_overlapping_cards){
                        let overlapping_tile = c.grid[start_coords[i][0]][start_coords[i][1]];

                        // if the overlapping card has a tile there, AND it is not equal to the one we are attempting to move there,
                        if (!are_tiles_equal(overlapping_tile, start_tiles[i]) && overlapping_tile.empty === false){
                            continue try_transformation;
                        }
                    }
                }


            }

            // checks if any of the overlapping cards have tiles that are different to the card moving there
            let new_coords = get_tile_coords(new_transformation.i, new_transformation.j, new_transformation.rotation, card.tiles.length);
            let new_tiles = get_rotated_sequence(card.tiles, new_transformation.rotation);
            for (let i = 0; i < new_coords.length; i++){
                for (let c of overlapping_cards){
                    let overlapping_tile = c.grid[new_coords[i][0]][new_coords[i][1]];
                    
                    // if the overlapping card has a tile there, AND it is not equal to the one we are attempting to move there,
                    if (!are_tiles_equal(overlapping_tile, new_tiles[i]) && overlapping_tile.empty === false){
                        continue try_transformation;
                    }
                }
            }


            // If it has gotten to this point, then it is a possible transformation
            possible_transformations.push(new_transformation);

        }

    }

    return possible_transformations;

}

function get_overlapping_cards(i, j, rotation, cardset){

    let overlapping_cards = [];

    for (let card of cardset){

        for (let coord of global_overlap_array[rotation][i][j][card.location.rotation]){
            if (coord[0] === card.location.i && coord[1] === card.location.j){
                overlapping_cards.push(card);
            }
        }

    }

    return overlapping_cards;

}

// takes a location, direction and amount of tiles
// returns an array of the corresponding [i,j] coordinates
function get_tile_coords(i, j, direction, amount){

    switch (direction){
        case 0:
            return [...Array(amount).keys()].map((x) => [i, j + x]);
        case 1:
            return [...Array(amount).keys()].map((x) => [i + x, j]);
        case 2:
            return [...Array(amount).keys()].map((x) => [i, j - x]);
        case 3:
            return [...Array(amount).keys()].map((x) => [i - x, j]);
    }

}

// returns an array that allows you to get an array of coordinates describing which cards would overlap a given one
// this only has to run once idc how slow it is
function construct_overlap_array(grid_width, grid_height, card_length){

    let overlap_array = [];

    for (let target_rotation = 0; target_rotation < 4; target_rotation++){

        let current_rotation_array = [];

        for (let target_i = 0; target_i < grid_height; target_i++){

            let current_i_array = [];

            for (let target_j = 0; target_j < grid_width; target_j++){

                let current_j_array = [];

                for (let test_rotation = 0; test_rotation < 4; test_rotation++){

                    let i_range = [target_i,target_i];
                    let j_range = [target_j,target_j];

                    

                    // this is a dumb way of doing it you could use the ? operator
                    switch (target_rotation){
                        case 0:
                            j_range[1] += (card_length - 1);
                            break;
                        case 1:
                            i_range[1] += (card_length - 1);
                            break;
                        case 2:
                            j_range[0] -= (card_length - 1);
                            break;
                        case 3:
                            i_range[0] -= (card_length - 1);
                            break;
                    }

                    switch (test_rotation){
                        case 0:
                            j_range[0] -= (card_length - 1);
                            break;
                        case 1:
                            i_range[0] -= (card_length - 1);
                            break;
                        case 2:
                            j_range[1] += (card_length - 1);
                            break;
                        case 3:
                            i_range[1] += (card_length - 1);
                            break;
                    }

                    let possible_coords = [];
                    for (let i = i_range[0]; i <= i_range[1]; i++){
                        for (let j = j_range[0]; j <= j_range[1]; j++){
                            possible_coords.push([i,j]);
                        }
                    }
                    current_j_array.push(possible_coords);

                    
                }
                current_i_array.push(current_j_array);
            }
            current_rotation_array.push(current_i_array);
        }
        overlap_array.push(current_rotation_array);
    }
    return overlap_array;
}

// applies the given transformation to the given cardset locations and returns it
// does not affect the original
function transform_cardset(original_cardset, transformation, grid_size = 15){

    let cardset = structuredClone(original_cardset);

    let affected_card = cardset[transformation.card_index];


    // if theres a card at the target destination, sets its location to that of the original card
    let card_at_target_location = get_card_here(cardset, transformation.i, transformation.j, transformation.rotation);
    if (card_at_target_location !== null){
        transformation.other_card_index = cardset.indexOf(card_at_target_location);
        Object.assign(card_at_target_location.location, affected_card.location);
        // updates the isolated grid
        card_at_target_location.grid = get_isolated_grid(grid_size, grid_size, card_at_target_location);
    }

    Object.assign(affected_card.location, transformation);
    affected_card.grid = get_isolated_grid(grid_size, grid_size, affected_card);

    return cardset;

}

function update_rotation_counts(rotation_counts, transformation, cardset){

    let affected_card = cardset[transformation.card_index];

    // if its NOT swapping with another card
    if (get_card_here(cardset, transformation.i, transformation.j, transformation.rotation) === null){
        rotation_counts[affected_card.location.rotation] -= 1;
        rotation_counts[transformation.rotation] += 1;
    }
}



// returns the card here if there is one, otherwise null
function get_card_here(cardset, i, j, direction){

    let occupied_coordinates = get_tile_coords(i, j, direction, cardset[0].tiles.length);

    for (let card of cardset){

        let card_tiles = get_tile_coords(card.location.i, card.location.j, card.location.rotation, card.tiles.length);

        // if it occupies the same tiles or the same tiles in reverse, that card is here
        if (are_arrays_of_arrays_equal(occupied_coordinates, card_tiles) || are_arrays_of_arrays_equal(occupied_coordinates, card_tiles.toReversed())){
            return card;
        }
    }

    return null;

}

// returns an empty grid with all the cards from the cardset on it
function get_grid_with_cardset(cardset, grid_size = 15){

    // construct grid with all the cards on it, and the other tiles empty
    let grid = get_empty_grid(grid_size,grid_size);
    for (let k = 0; k < cardset.length; k++){
        place_sequence_at(cardset[k].tiles, grid, cardset[k].location.i, cardset[k].location.j, cardset[k].location.rotation);
    }

    return grid;

}

// scores a cardset on how good it is and how different it is to the original cardset
// note that the cardset passed in is NOT transformed yet
function score_cardset(cardset, original_cardset, transformation, min_rotation, max_rotation){

    let score = 0;

    // gets indices of any cards affected by the transformation
    let affected_cards = [cardset[transformation.card_index]];
    let new_locations = [transformation];
    let original_cards = [original_cardset[transformation.card_index]];

    // if theres a card at the target destination, its also an affected card
    let card_at_target_location = get_card_here(cardset, transformation.i, transformation.j, transformation.rotation);
    if (card_at_target_location !== null){
        affected_cards.push(card_at_target_location);
        new_locations.push(affected_cards[0]);
        original_cards.push(original_cardset[cardset.indexOf(card_at_target_location)]);
    }

    for (let i = 0; i < affected_cards.length; i++){

        let card = affected_cards[i];
        let new_location = new_locations[i];
        let original = original_cards[i];

        // Changing to different coords to the original (25)
        if ((are_coords_equal(card.location, original.location)) && (!are_coords_equal(new_location, original.location))){
            score += 25;
        } else if ((!are_coords_equal(card.location, original.location)) && (are_coords_equal(new_location, original.location))){
            score -= 25;
        }

        // Changing to a different rotation than the original (25)
        if ((card.location.rotation === original.location.rotation) && (new_location.rotation !== original.location.rotation)){
            score += 25;
        } else if ((card.location.rotation !== original.location.rotation) && (new_location.rotation === original.location.rotation)){
            score -= 25;
        }


        // TODO: Closing the gap on the amount of cards of each rotation (5-10)
        if (card.location.rotation === min_rotation){
            score -= 20;
        } else if (card.location.rotation === max_rotation){
            score += 20;
        }
        if (new_location.rotation === min_rotation){
            score += 20;
        } else if (new_location.rotation === max_rotation){
            score -= 20;
        }



    }

    return score;

}

// scores a grid on how well it meets our criteria
function score_grid(grid, cardset, transformation, grid_size){

    let new_cardset = transform_cardset(cardset, transformation, grid_size);
    let new_grid = get_grid_with_cardset(cardset);

    let score = 0;

    return score;

}

// returns true if the i and j attributes of the given objects are equal
function are_coords_equal(object1, object2){
    return (object1.i === object2.i && object1.j === object2.j);
}

// returns an array of valid coordinates to pick a card of the given size from
// coordinates are 2 element arrays [i,j]
function get_valid_spaces(grid_size, card_size, direction){

    x_boundaries = [(direction === 2) ? (card_size - 1) : 0, (direction === 0) ? (grid_size - card_size) : grid_size - 1];
    y_boundaries = [(direction === 3) ? (card_size - 1) : 0, (direction === 1) ? (grid_size - card_size) : grid_size - 1];

    let valid_spaces = [];

    for (let x = x_boundaries[0]; x <= x_boundaries[1]; x++){
        for (let y = y_boundaries[0]; y <= y_boundaries[1]; y++){
            valid_spaces.push([y,x]);
        }
    }

    return valid_spaces;

}

// returns true if two tile objects are the same, false otherwise
// always returns false if one tile is falsy
function are_tiles_equal(tile1,tile2){
    // if its null or undefined or such, returns false
    if (!tile1 || !tile2){
        return false;
    }
    // checks if their colours are different, or if one is empty and the other is not
    if (tile1.colour !== tile2.colour || tile1.empty !== tile2.empty){
        return false;
    }
    // so if they have the same pattern and colour, returns true if the rotational symmetry means they look the same
    return are_patterns_equal(tile1,tile2);
}

function are_patterns_equal(tile1,tile2){
    // checks type of pattern
    if (tile1.pattern !== tile2.pattern){
        return false;
    }
    // checks rotation of pattern
    return (tile1.rotation - tile2.rotation) % PATTERN_SYMMETRY[tile1.pattern] == 0;
}

// returns the number of tiles in common between two sequences
function count_common_tiles(sequence1,sequence2){
    let count = 0;
    for (let i = 0; i < sequence1.length; i++){
        if (are_tiles_equal(sequence1[i],sequence2[i])){
            count += 1;
        }
    }
    return count;
}

// returns the number of tiles in common between two sequences, except one is reversed
function count_common_tiles_reverse(sequence1,sequence2){
    let sequence2_rotated = get_rotated_sequence(sequence2, 2).toReversed();
    let count = 0;
    for (let i = 0; i < sequence1.length; i++){
        if (are_tiles_equal(sequence1[i],sequence2_rotated[i])){
            count += 1;
        }
    }
    return count;
}

// returns the tile <distance> tiles away in given direction, returning null if out of grid
function get_relative_tile(grid,i,j,direction,distance){
    switch(direction){
        case 0:
            if (j+distance>=grid[0].length)return null;
            return grid[i][j+distance];
        case 1:
            if (i+distance>=grid.length)return null;
            return grid[i+distance][j];
        case 2:
            if (j-distance<0)return null;
            return grid[i][j-distance];
        case 3:
            if (i-distance<0)return null;
            return grid[i-distance][j];
    }
}

// returns the tiles up to but excluding <distance> tiles away in given direction, returning null if out of grid
function get_tiles_in_direction(grid,i,j,direction,distance){
    let found_tiles = [];
    for (let k = 0; k < distance; k++){
        found_tiles.push(get_relative_tile(grid,i,j,direction,k));
    }
    return found_tiles;
}

// returns a new array with clones of all the tiles but rotated
function get_rotated_sequence(sequence,rotation){

    let new_sequence = [];

    for (let tile of sequence){
        let new_tile = structuredClone(tile);
        new_tile.rotation = (new_tile.rotation + rotation) % 4;
        new_sequence.push(new_tile);
    }

    return new_sequence;
}

// returns a 4-element array of every rotation of the sequence
function get_all_rotated_sequences(sequence){
    
    let rotated_sequences = [sequence];

    for (let i = 1; i < 4; i++){
        rotated_sequences.push(get_rotated_sequence(sequence,i))
    }

    return rotated_sequences;
}

// returns an array of objects, for each instance found. attributes are i, j and rotation (0 = right, then acw)
// note that if a sequence has rotational symmetry, the same tiles may come up twice
// method: loops through every tile in the grid. If it equals the first tile in the sequence, then checks all 4 directions to see if it is the sequence
function find_closest_sequence_in_grid(sequence, grid, disallow_mismatches = true){

    let instances = [];

    let most_common_tiles = 0;

    let rotated_sequences = get_all_rotated_sequences(sequence);

    for (let i = 0; i < grid.length; i++){
        for (let j = 0; j < grid[0].length; j++){
            // for each direction, checks if the tiles in that direction are the sequence
            for (let direction = 0; direction < 4; direction++){
                let tiles_in_direction = get_tiles_in_direction(grid,i,j,direction,sequence.length);
                let common_tiles = count_common_tiles(tiles_in_direction,rotated_sequences[direction]);
                

                // if disallowing mismatches, the amount of empty tiles plus matching tiles must sum to the length of the sequence, ie. no non matching tiles
                if (disallow_mismatches){
                    if (common_tiles + count_common_tiles(tiles_in_direction, Array(5).fill(get_empty_tile())) !== sequence.length){
                        continue;
                    }
                }

                if (common_tiles > most_common_tiles){
                    // adds it to the list of found instances
                    instances = [{
                        i: i,
                        j: j,
                        rotation: direction,
                    }];
                    most_common_tiles = common_tiles;
                } else if (common_tiles === most_common_tiles){
                    // adds it to the list of found instances
                    instances.push({
                        i: i,
                        j: j,
                        rotation: direction,
                    });
                }
            }
        }
    }

    if (instances.length === 0){
        most_common_tiles = -1;

    }

    return {
        instances: instances,
        common_tiles: most_common_tiles,
    };

}

// gets a grid with only the card on it
function get_isolated_grid(width, height, card){

    let isolated_grid = get_empty_grid(width, height);
    place_sequence_at(card.tiles, isolated_grid, card.location.i, card.location.j, card.location.rotation);
    return structuredClone(isolated_grid);

}


// creates a 2d array of empty tile objects and returns it
function get_empty_grid(width,height){
    let new_grid = [];
    let empty_tile = get_empty_tile();
    for (let i = 0; i < height; i++){
        let new_row = [];
        for (let j = 0; j < width; j++){
            new_row.push(get_empty_tile());
        }
        new_grid.push(new_row);
    }
    return new_grid;
}

function get_empty_tile(){
    return {
        colour: 0,
        pattern: 0,
        rotation: 0,
        empty: true,
    };
}

// places an array of tiles on the grid at the given i and j and rotation
function place_sequence_at(card, grid, i, j, rotation){

    let rotated_card = get_rotated_sequence(card, rotation);
    let affected_tiles = get_tiles_in_direction(grid, i, j, rotation, card.length);

    for (let k = 0; k < card.length; k++){
        // sets the attributes of the affected tile to be equal to that of the rotated card
        Object.assign(affected_tiles[k], rotated_card[k]);
    }
}

// returns the actual grid to be used in the final version
function get_real_grid(){

    let input_array = [
        ["0  ","0  ","1  ","1  ","2  ","3  ","0  ","0  ","4  ","4  ","0  ","1  ","3  ","3  ","2  "],
        ["0  ","0  ","2  ","2  ","4  ","4  ","0  ","0  ","4  ","4  ","1  ","4  ","1  ","4  ","3  "],
        ["4  ","1  ","3  ","3  ","4  ","4  ","3  ","1  ","1  ","3  ","3  ","0  ","1  ","1  ","3  "],
        ["2  ","1  ","3  ","3  ","0  ","0  ","2  ","2  ","4  ","3  ","3  ","2  ","1  ","1  ","2  "],
        ["3  ","3  ","4  ","2  ","1  ","1  ","2  ","2  ","4  ","1  ","4  ","4  ","3  ","2  ",""],
        ["3  ","3  ","1  ","2  ","1  ","1  ","3  ","3  ","0  ","3  ","4  ","4  ","0  ","4  ",""],
        ["4  ","4  ","1  ","0  ","0  ","4  ","2  ","2  ","1  ","1  ","0  ","1  ","3  ","0  ","0  "],
        ["4  ","4  ","3  ","0  ","0  ","4  ","2  ","2  ","4  ","4  ","3  ","2  ","1  ","0  ","0  "],
        ["0  ","0  ","2  ","2  ","1  ","1  ","3  ","1  ","3  ","3  ","0  ","4  ","0  ","3  ",""],
        ["0  ","0  ","3  ","3  ","2  ","4  ","2  ","1  ","3  ","3  ","1  ","1  ","","",""],
        ["3  ","1  ","0  ","4  ","4  ","3  ","3  ","4  ","1  ","2  ","4  ","4  ","","",""],
        ["0  ","1  ","1  ","1  ","3  ","3  ","3  ","2  ","4  ","2  ","4  ","4  ","","",""],
        ["1  ","4  ","4  ","3  ","0  ","1  ","0  ","0  ","2  ","3  ","1  ","0  ","","",""],
        ["4  ","2  ","0  ","1  ","3  ","4  ","0  ","0  ","1  ","0  ","4  ","0  ","","",""],
        ["3  ","3  ","1  ","1  ","2  ","2  ","4  ","2  ","1  ","1  ","0  ","1  ","","",""]
    ];

    

    let grid = [];

    for (let i = 0; i < input_array.length; i++){
        let input_row = input_array[i];
        let row = [];
        for (let j = 0; j < input_row.length; j++){
            let tile_string = input_row[j];
            let tile_colour = parseInt(tile_string.charAt(0));
            let tile_pattern = parseInt(tile_string.charAt(1));
            let tile_rotation = parseInt(tile_string.charAt(2));
            row.push({
                colour: tile_colour,
                pattern: tile_pattern,
                rotation: tile_rotation,
                empty: false,
            });
        }
        grid.push(row);
    }
    return grid;
}

// randomly generates a grid and returns it
function get_test_grid(size){

    let test_grid = [];

    for (let i = 0; i < size; i++){
        let row = [];
        for (let j = 0; j < size; j++){
            row.push({
                colour: getRandomInt(0,5),
                pattern: getRandomInt(1,8),
                rotation: getRandomInt(0,3),
                empty: false,
            });
        }
        test_grid.push(row);
    }

    return test_grid;
}

// randomly generates a card set and returns it
function get_test_cardset(size, card_size){

    let test_cardset = [];

    for (let i = 0; i < size; i++){
        let card = [];
        for (let j = 0; j < card_size; j++){
            card.push({
                colour: getRandomInt(0,5),
                pattern: getRandomInt(1,8),
                rotation: getRandomInt(0,3),
                empty: false,
            });
        }
        test_cardset.push(card);
    }

    return test_cardset;
}



/**
 * Returns a random number between min (inclusive) and max (exclusive)
 */
function getRandomArbitrary(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * Returns a random integer between min (inclusive) and max (inclusive).
 * The value is no lower than min (or the next integer greater than min
 * if min isn't an integer) and no greater than max (or the next integer
 * lower than max if max isn't an integer).
 * Using Math.round() will give you a non-uniform distribution!
 */
function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// checks if two arrays contain the same elements
// note if they both contain arrays, those arrays must have the same reference to return true
function are_arrays_equal(array1,array2){
	if (array1.length != array2.length){
		return false;
	}
	for (let i = 0; i<array1.length; i++){
		if (array1[i] != array2[i]){
			return false;
		}
	}
	return true;
}

// same as are_arrays_equal but for arrays of arrays
function are_arrays_of_arrays_equal(array1, array2){
    if (array1.length != array2.length){
		return false;
	}
	for (let i = 0; i<array1.length; i++){
		if (!are_arrays_equal(array1[i],array2[i])){
			return false;
		}
	}
	return true;

}

function shuffle(array) {
  let currentIndex = array.length;

  // While there remain elements to shuffle...
  while (currentIndex != 0) {

    // Pick a remaining element...
    let randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;

    // And swap it with the current element.
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
}