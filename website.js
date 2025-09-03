// grid_data: 2d array of unspecified dimensions representing a grid. Each element is an object with attributes colour, pattern, rotation

// converts number colours to hex
let colour_list = [];

// test values, can delete
let temp_tile_1 = {colour: "purple", pattern: 0, rotation: 1,};

// creates a html element with the corresponding grid and returns it
function draw_grid(grid_data){

    let grid_element = document.createElement("div");
    grid_element.className = "gridElement";


    console.log(grid_data);

    for (let i = 0; i < grid_data.length; i++){
        for (let j = 0; j < grid_data[0].length; j++){

            let tile_data = grid_data[i][j];

            let new_tile = document.createElement("img");

            console.log(tile_data.pattern);

            new_tile.src = "pattern_" + String(tile_data.pattern + 1) + ".png";
            new_tile.className = "gridTile";
            new_tile.style.backgroundColor = colour_list[tile_data.colour];
            new_tile.style.rotate = 90*tile_data.rotation + "deg";

            grid_element.appendChild(new_tile);

        }
    }

    return grid_element;

}

function generate_pressed(){
    document.body.appendChild(draw_grid([[temp_tile_1,temp_tile_1],[temp_tile_1,temp_tile_1]]));
}