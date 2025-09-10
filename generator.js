// value at index n tells you whether pattern n has rotational symmetry. 1=90deg, 2=180deg, 4=none
let PATTERN_SYMMETRY = [1,2,4,1,1,2,4,4,1]

//runs when worker.postMessage() is ran in main code
onmessage = function(message_data){
    console.log(message_data.data);
    worker_called(message_data.data)
}


function worker_called(parameters){
    console.log("starting!");
    let cards_left = -1;
    let result
    while (cards_left !== 0){
        console.log("bazinga!");
        result = try_generate_grid(parameters);
        cards_left = result.cards_left;
        console.log(cards_left);
    }
    postMessage(result);
}


function try_generate_grid(parameters){

    let cardset = structuredClone(parameters.cardset);
    let grid_width = parameters.grid_width;
    let grid_height = parameters.grid_height;
    let colour_count = parameters.colour_count;
    let pattern_count = parameters.pattern_count;

    let grid = empty_grid(grid_width,grid_height);
    let cardset_size = cardset.length;

    for (let i = 0; i < cardset_size; i++){

        let best_card
        let best_instance = null;
        let best_fit = 0;
        let most_adjacent_walls = -1;

        for (card of cardset){

            let closest_sequences = find_closest_sequence_in_grid(card, grid);

            // if it overlaps more than the current best
            if (closest_sequences.common_tiles > best_fit){
                best_card = card;
                let wall_data = get_best_instance(closest_sequences.instances);
                best_instance = wall_data.instance;
                most_adjacent_walls = wall_data.most_adjacent_walls;
            
            // if it overlaps as many tiles as the current best
            } else if (closest_sequences.common_tiles === best_fit){
                let wall_data = get_best_instance(closest_sequences.instances);
                let instance = wall_data.instance;
                let adjacent_walls = wall_data.most_adjacent_walls;
                // if the new placement is adjacent to more walls, it becomes the best placement, or if its equal and a random chance succeeds
                if (adjacent_walls > most_adjacent_walls || (adjacent_walls === most_adjacent_walls && Math.random() < 0.5)){
                    best_card = card;
                    best_instance = instance;
                    most_adjacent_walls = adjacent_walls;
                }
            }

            
            
        }

        if (best_instance === null){
            console.log("couldn't place any :(");
            return {
                grid: grid,
                cards_left: cardset.length,
            };
        }

        place_sequence_at(best_card, grid, best_instance.i, best_instance.j, best_instance.rotation);

        cardset.splice(cardset.indexOf(best_card),1);

    }



    return {
        grid: grid,
        cards_left: cardset.length,
    };

}

// creates a 2d array of empty tile objects and returns it
function empty_grid(width,height){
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


// returns an array of objects, for each instance found. attributes are i, j and rotation (0 = right, then acw)
// note that if a sequence has rotational symmetry, the same tiles may come up twice
// method: loops through every tile in the grid. If it equals the first tile in the sequence, then checks all 4 directions to see if it is the sequence
function find_sequence_in_grid(sequence, grid){

    let instances = [];

    let rotated_sequences = get_all_rotated_sequences(sequence);

    for (let i = 0; i < grid.length; i++){
        for (let j = 0; j < grid[0].length; j++){
            // does nothing if the first tile is not the same
            if (!are_tiles_equal(sequence[0],grid[i][j])){
                continue;
            }
            // for each direction, checks if the tiles in that direction are the sequence
            for (let direction = 0; direction < 4; direction++){
                let tiles_in_direction = get_tiles_in_direction(grid,i,j,direction,sequence.length);
                if (count_common_tiles(tiles_in_direction,rotated_sequences[direction]) === sequence.length){
                    // if so, adds it to the list of found instances
                    instances.push({
                        i: i,
                        j: j,
                        rotation: direction,
                    });
                }
            }
        }
    }

    return instances;

}


// returns a 4-element array of every rotation of the sequence
function get_all_rotated_sequences(sequence){
    
    let rotated_sequences = [sequence];

    for (let i = 1; i < 4; i++){
        rotated_sequences.push(get_rotated_sequence(sequence,i))
    }

    return rotated_sequences;
}

// returns a new array with clones of all the tiles but rotated
function get_rotated_sequence(sequence,rotation){

    let new_sequence = [];

    for (tile of sequence){
        let new_tile = structuredClone(tile);
        new_tile.rotation = (new_tile.rotation + rotation) % 4;
        new_sequence.push(new_tile);
    }

    return new_sequence;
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

// returns true if two tile objects are the same, false otherwise
// always returns false if one tile is falsy
function are_tiles_equal(tile1,tile2){
    // if its null or undefined or such, returns false
    if (!tile1 || !tile2){
        return false;
    }
    // checks if their patterns or colours are different, or if one is empty and the other is not
    if (tile1.pattern !== tile2.pattern || tile1.colour !== tile2.colour || tile1.empty !== tile2.empty){
        return false;
    }
    // so if they have the same pattern and colour, returns true if the rotational symmetry means they look the same
    return (tile1.rotation - tile2.rotation) % PATTERN_SYMMETRY[tile1.pattern] == 0;
}

// returns the tiles up to but excluding <distance> tiles away in given direction, returning null if out of grid
function get_tiles_in_direction(grid,i,j,direction,distance){
    let found_tiles = [];
    for (let k = 0; k < distance; k++){
        found_tiles.push(get_relative_tile(grid,i,j,direction,k));
    }
    return found_tiles;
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

// gets the instance that borders the most walls
function get_best_instance(instance_array,grid, card_length){
    let most_adjacent_walls = -1;
    let best_instance = null;
    for (instance of instance_array){
        let adjacent_walls = count_adjacent_walls(grid, instance.i, instance.j, instance.rotation, card_length);
        if (adjacent_walls > most_adjacent_walls){
            most_adjacent_walls = adjacent_walls;
            best_instance = instance;
        }
    }
    return {
        instance: best_instance,
        most_adjacent_walls: most_adjacent_walls,
    }
}

// counts the filled/wall tiles adjacent to a sequence placed at the given specifications
function count_adjacent_walls(grid, i, j, direction, distance){
    let found_walls = 0;
    for (let k = 0; k < distance; k++){
        for (let side = 0; side < 4; side++){
            if (are_tiles_equal(get_empty_tile(),get_relative_tile(grid, i, j, side)) || get_relative_tile(grid, i, j, side) === null){
                found_walls += 1;
            }
        }

    }
    return found_walls;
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
