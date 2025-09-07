
//board
let board;
let boardWidth = 360;
let boardHeight = 640;
let context;

//bird
let birdWidth = 48; //increased size for better visibility
let birdHeight = 36;
let birdX = boardWidth/8;
let birdY = boardHeight/2;
let birdImg;

let bird = {
    x : birdX,
    y : birdY,
    width : birdWidth,
    height : birdHeight
}

//pipes
let pipeArray = [];
let pipeWidth = 64; //width/height ratio = 384/3072 = 1/8
let pipeHeight = 512;
let pipeX = boardWidth;
let pipeY = 0;

let topPipeImg;
let bottomPipeImg;

//coins (green candles)
let coinArray = [];
let coinImg;
let coinWidth = 50;
let coinHeight = 50;

//physics
let velocityX = -1.5; //pipes moving left speed (reduced for easier gameplay)
let velocityY = 0; //bird jump speed
let gravity = 0.20; //further reduced gravity for even easier control

let gameOver = false;
let score = 0;
let coinScore = 0;

window.onload = function() {
    board = document.getElementById("board");
    board.height = boardHeight;
    board.width = boardWidth;
    context = board.getContext("2d"); //used for drawing on the board

    //draw flappy bird
    // context.fillStyle = "green";
    // context.fillRect(bird.x, bird.y, bird.width, bird.height);

    //load images
    birdImg = new Image();
    birdImg.src = "./babyevilbroak.png";
    birdImg.onload = function() {
        context.drawImage(birdImg, bird.x, bird.y, bird.width, bird.height);
    }

    topPipeImg = new Image();
    topPipeImg.src = "./redcandle.png";

    bottomPipeImg = new Image();
    bottomPipeImg.src = "./redcandle.png";

    coinImg = new Image();
    coinImg.src = "./greencandles.png";

    requestAnimationFrame(update);
    setInterval(placePipes, 1500); //every 1.5 seconds
    setInterval(placeCoins, 2000); //spawn coins every 2 seconds
    document.addEventListener("keydown", moveBird);
}

function update() {
    requestAnimationFrame(update);
    if (gameOver) {
        return;
    }
    context.clearRect(0, 0, board.width, board.height);

    //bird
    velocityY += gravity;
    // bird.y += velocityY;
    bird.y = Math.max(bird.y + velocityY, 0); //apply gravity to current bird.y, limit the bird.y to top of the canvas
    context.drawImage(birdImg, bird.x, bird.y, bird.width, bird.height);

    if (bird.y > board.height) {
        gameOver = true;
    }

    //pipes
    for (let i = 0; i < pipeArray.length; i++) {
        let pipe = pipeArray[i];
        pipe.x += velocityX;
        context.drawImage(pipe.img, pipe.x, pipe.y, pipe.width, pipe.height);

        if (!pipe.passed && bird.x > pipe.x + pipe.width) {
            score += 0.5; //0.5 because there are 2 pipes! so 0.5*2 = 1, 1 for each set of pipes
            pipe.passed = true;
        }

        if (detectCollision(bird, pipe)) {
            gameOver = true;
        }
    }

    //clear pipes
    while (pipeArray.length > 0 && pipeArray[0].x < -pipeWidth) {
        pipeArray.shift(); //removes first element from the array
    }

    //coins (green candles)
    for (let i = 0; i < coinArray.length; i++) {
        let coin = coinArray[i];
        coin.x += velocityX;
        context.drawImage(coin.img, coin.x, coin.y, coin.width, coin.height);

        //check if bird collected the coin
        if (detectCoinCollision(bird, coin)) {
            coinScore += 10;
            coinArray.splice(i, 1); //remove collected coin
            i--; //adjust index after removal
        }
    }

    //clear coins that have moved off screen
    while (coinArray.length > 0 && coinArray[0].x < -coinWidth) {
        coinArray.shift();
    }

    //score
    context.fillStyle = "white";
    context.font="20px 'Courier New', monospace";
    context.fillText("Pipes: " + score, 5, 25);
    context.fillText("Coins: " + coinScore, 5, 50);
    context.fillText("Total: " + (score + coinScore), 5, 75);

    if (gameOver) {
        context.font="24px 'Courier New', monospace";
        context.fillText("GAME OVER", 5, 105);
    }
}

function placePipes() {
    if (gameOver) {
        return;
    }

    //(0-1) * pipeHeight/2.
    // 0 -> -128 (pipeHeight/4)
    // 1 -> -128 - 256 (pipeHeight/4 - pipeHeight/2) = -3/4 pipeHeight
    let randomPipeY = pipeY - pipeHeight/4 - Math.random()*(pipeHeight/2);
    let openingSpace = board.height/3; // increased gap between candles

    let topPipe = {
        img : topPipeImg,
        x : pipeX,
        y : randomPipeY,
        width : pipeWidth,
        height : pipeHeight,
        passed : false
    }
    pipeArray.push(topPipe);

    let bottomPipe = {
        img : bottomPipeImg,
        x : pipeX,
        y : randomPipeY + pipeHeight + openingSpace,
        width : pipeWidth,
        height : pipeHeight,
        passed : false
    }
    pipeArray.push(bottomPipe);
}

function moveBird(e) {
    if (e.code == "Space" || e.code == "ArrowUp" || e.code == "KeyX") {
        //jump
        velocityY = -6; //balanced jump strength

        //reset game
        if (gameOver) {
            bird.y = birdY;
            pipeArray = [];
            coinArray = [];
            score = 0;
            coinScore = 0;
            gameOver = false;
        }
    }
}

function placeCoins() {
    if (gameOver) {
        return;
    }

    let randomCoinY = Math.random() * (boardHeight - coinHeight - 100) + 50; // Random Y position with margins
    
    let coin = {
        img: coinImg,
        x: boardWidth,
        y: randomCoinY,
        width: coinWidth,
        height: coinHeight
    };
    coinArray.push(coin);
}

function detectCoinCollision(bird, coin) {
    return bird.x < coin.x + coin.width &&
           bird.x + bird.width > coin.x &&
           bird.y < coin.y + coin.height &&
           bird.y + bird.height > coin.y;
}

function detectCollision(a, b) {
    // Make collision more forgiving by reducing effective candle width
    let effectiveWidth = b.width * 0.6; // Use only 60% of candle width for collision
    let widthOffset = (b.width - effectiveWidth) / 2; // Center the collision area
    
    return a.x < b.x + effectiveWidth + widthOffset &&   
           a.x + a.width > b.x + widthOffset &&   
           a.y < b.y + b.height &&  
           a.y + a.height > b.y;    
}