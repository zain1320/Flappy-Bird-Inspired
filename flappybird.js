
//board
let board;
let boardWidth = 360;
let boardHeight = 640;
let context;

//bird
let birdWidth = 70; //made extra big for maximum visibility
let birdHeight = 52;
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
let lastTouchTime = 0;

window.onload = function() {
    board = document.getElementById("board");
    
    // Mobile optimization: Set canvas size properly
    const dpr = window.devicePixelRatio || 1;
    const rect = board.getBoundingClientRect();
    
    // Set actual canvas size for mobile
    board.width = boardWidth * dpr;
    board.height = boardHeight * dpr;
    
    // Scale canvas back down using CSS
    board.style.width = boardWidth + 'px';
    board.style.height = boardHeight + 'px';
    
    context = board.getContext("2d");
    context.scale(dpr, dpr); // Scale context for high DPI displays
    
    // Optimize canvas for mobile performance
    context.imageSmoothingEnabled = false;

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
    
    // Optimized touch controls for mobile
    document.addEventListener("touchstart", handleTouch, { passive: false });
    document.addEventListener("touchend", handleTouch, { passive: false });
    document.addEventListener("click", handleTouch);
    
    // Prevent all unwanted mobile behaviors
    document.addEventListener("touchmove", function(e) {
        e.preventDefault();
    }, { passive: false });
    
    document.addEventListener("gesturestart", function(e) {
        e.preventDefault();
    });
    
    document.addEventListener("gesturechange", function(e) {
        e.preventDefault();
    });
    
    document.addEventListener("gestureend", function(e) {
        e.preventDefault();
    });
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
    let openingSpace = board.height/2.5; // even bigger gap for larger character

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

function handleTouch(e) {
    e.preventDefault();
    e.stopPropagation();
    
    // Prevent double-tap zoom on mobile
    if (e.type === 'touchend') {
        return;
    }
    
    // Add slight delay to prevent multiple rapid touches
    if (Date.now() - lastTouchTime < 100) {
        return;
    }
    lastTouchTime = Date.now();
    
    jump();
}

function moveBird(e) {
    if (e.code == "Space" || e.code == "ArrowUp" || e.code == "KeyX") {
        jump();
    }
}

function jump() {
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

function placeCoins() {
    if (gameOver) {
        return;
    }

    let safeY;
    let attempts = 0;
    let maxAttempts = 20;
    
    // Try to find a safe Y position that doesn't collide with pipes
    do {
        safeY = Math.random() * (boardHeight - coinHeight - 100) + 50;
        attempts++;
    } while (isCoinCollidingWithPipes(boardWidth, safeY) && attempts < maxAttempts);
    
    // If we couldn't find a safe spot after many attempts, place it in center area
    if (attempts >= maxAttempts) {
        safeY = boardHeight / 2 - coinHeight / 2;
    }
    
    let coin = {
        img: coinImg,
        x: boardWidth,
        y: safeY,
        width: coinWidth,
        height: coinHeight
    };
    coinArray.push(coin);
}

function isCoinCollidingWithPipes(coinX, coinY) {
    // Check if coin would collide with any existing pipes
    for (let i = 0; i < pipeArray.length; i++) {
        let pipe = pipeArray[i];
        // Add safety margin around pipes (50px buffer)
        let safetyMargin = 50;
        
        if (coinX < pipe.x + pipe.width + safetyMargin && 
            coinX + coinWidth > pipe.x - safetyMargin &&
            coinY < pipe.y + pipe.height + safetyMargin && 
            coinY + coinHeight > pipe.y - safetyMargin) {
            return true; // Collision detected
        }
    }
    return false; // No collision
}

function detectCoinCollision(bird, coin) {
    return bird.x < coin.x + coin.width &&
           bird.x + bird.width > coin.x &&
           bird.y < coin.y + coin.height &&
           bird.y + bird.height > coin.y;
}

function detectCollision(a, b) {
    // Make collision much more forgiving for bigger character
    let effectiveWidth = b.width * 0.5; // Use only 50% of candle width for collision
    let effectiveHeight = b.height * 0.8; // Use only 80% of candle height
    let widthOffset = (b.width - effectiveWidth) / 2; // Center the collision area
    let heightOffset = (b.height - effectiveHeight) / 2;
    
    // Also make the character's collision box smaller
    let characterWidth = a.width * 0.7; // Use only 70% of character width
    let characterHeight = a.height * 0.7; // Use only 70% of character height
    let characterWidthOffset = (a.width - characterWidth) / 2;
    let characterHeightOffset = (a.height - characterHeight) / 2;
    
    return (a.x + characterWidthOffset) < (b.x + effectiveWidth + widthOffset) &&   
           (a.x + characterWidthOffset + characterWidth) > (b.x + widthOffset) &&   
           (a.y + characterHeightOffset) < (b.y + effectiveHeight + heightOffset) &&  
           (a.y + characterHeightOffset + characterHeight) > (b.y + heightOffset);    
}