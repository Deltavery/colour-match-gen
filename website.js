// grid_data: 2d array of unspecified dimensions representing a grid. Each element is an object with attributes colour, pattern, rotation

// converts number colours to hex
let global_colour_list = ["DodgerBlue","Orange","Yellow","SlateBlue","Red","Plum"];

// tracks whether the web worker is currently generating a grid
// (Doesnt let it start another if true)
let global_generating = false;

// the web worker that generates the grids
let global_worker = new Worker("shuffler.js");

let global_parameters = {
    cardset: get_test_cardset(50, 5),
    grid_width: 15,
    grid_height: 15,
    colour_count: 6,
    pattern_count: 8,
    grid: get_real_grid(),
}

document.getElementById("baseGridHolder").appendChild(draw_grid(global_parameters.grid, 15));

// creates a html element with the corresponding grid and returns it
function draw_grid(grid_data, columns){

    // creates element to hold all the tiles in
    let grid_element = document.createElement("div");
    grid_element.className = "gridElement";
    grid_element.style.gridTemplateColumns = Array(columns).fill("1fr").toString().replaceAll(","," ");

    // for each tile in the grid...
    for (let i = 0; i < grid_data.length; i++){
        for (let j = 0; j < grid_data[0].length; j++){

            // gets the data of the specific tile
            let tile_data = grid_data[i][j];

            let new_tile = document.createElement("img");

            // sets image to the one matching the tile's pattern
            new_tile.src = "pattern_" + String(tile_data.pattern) + ".png";

            // updates the tile's style to match its properties
            new_tile.className = "gridTile";
            new_tile.style.backgroundColor = global_colour_list[tile_data.colour];
            new_tile.style.rotate = 90*tile_data.rotation + "deg";

            // adds the tile to the grid
            grid_element.appendChild(new_tile);

        }
    }

    return grid_element;

}

function generate_pressed(){
    if (!global_generating){
        // Starting the generation of the puzzle
        global_worker.postMessage(global_parameters);
        global_generating = true;
    }
}

// runs upon the puzzle being generated
global_worker.onmessage = function(event) {

    let event_data = event.data;

    switch (event_data.result_type){
        case "update":
            document.getElementById("gridHolder").innerHTML = "";
            document.getElementById("gridHolder").appendChild(draw_grid(event_data.grid, event_data.grid.length));
            document.getElementById("cardsetHolder").innerHTML = "";
            document.getElementById("cardsetHolder").appendChild(draw_grid(event_data.cardset.map((x) => x.tiles), 5));
            break;
        case "final":
            document.getElementById("gridHolder").innerHTML = "";
            document.getElementById("gridHolder").appendChild(draw_grid(event_data.grid, event_data.grid.length));
            break;
    }

    //console.log(event_data);

    //global_generating = false;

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

// returns the actual grid to be used in the final version
function get_real_grid(){

    let input_array = [
        ["040","040","410","530","281","222","533","080","262","163","431","452","230","110","130"],
        ["030","080","523","140","271","242","113","450","161","560","411","442","373","140","110"],
        ["110","231","372","063","320","081","140","340","582","173","260","561","260","061","572"],
        ["280","380","063","111","212","350","340","140","461","522","063","162","083","350","281"],
        ["080","480","412","310","413","313","320","081","512","133","120","471","252","570","171"],
        ["323","422","423","330","241","032","453","260","481","172","113","240","011","373","472"],
        ["432","221","320","283","460","141","232","143","010","311","440","031","122","523","580"],
        ["541","162","553","060","041","370","571","582","013","512","320","121","273","510","511"],
        ["250","230","431","022","013","273","572","560","451","372","423","422","353","113","012"],
        ["280","271","112","443","550","111","062","473","330","581","222","283","580","251","452"],
        ["513","060","461","310","380","480","271","512","283","360","241","242","022","123","363"],
        ["050","163","262","371","380","580","322","462","063","530","073","520","321","320","411"],
        ["322","033","370","051","422","243","180","061","360","411","432","263","380","351","262"],
        ["110","140","563","272","573","530","421","172","543","450","440","240","121","080","030"],
        ["130","110","022","371","570","543","040","431","372","563","140","140","530","040","040"]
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