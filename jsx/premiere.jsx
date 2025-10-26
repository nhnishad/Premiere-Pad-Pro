// Get current project information
function getProjectInfo() {
    try {
        var project = app.project;
        if (project) {
            return JSON.stringify({
                name: project.name,
                path: project.path,
                projectID: project.documentID
            });
        }
    } catch (e) {
        return null;
    }
    return null;
}

// Get current timecode
function getCurrentTimeCode() {
    try {
        var sequence = app.project.activeSequence;
        if (sequence) {
            var time = sequence.getPlayerPosition();
            var timecode = timecodeToString(time);
            return timecode;
        }
    } catch (e) {
        return "00:00:00:00";
    }
    return "00:00:00:00";
}

// Convert time to timecode string
function timecodeToString(time) {
    var frameRate = 30; // Default frame rate
    try {
        var sequence = app.project.activeSequence;
        if (sequence) {
            frameRate = sequence.timebase;
        }
    } catch (e) {}
    
    var totalFrames = Math.floor(time.seconds * frameRate);
    var hours = Math.floor(totalFrames / (frameRate * 3600));
    var minutes = Math.floor((totalFrames % (frameRate * 3600)) / (frameRate * 60));
    var seconds = Math.floor((totalFrames % (frameRate * 60)) / frameRate);
    var frames = totalFrames % frameRate;
    
    return pad(hours) + ":" + pad(minutes) + ":" + pad(seconds) + ":" + pad(frames);
}

function pad(num) {
    return (num < 10 ? "0" : "") + num;
}